import { createHash } from 'node:crypto'
import {
  cpSync,
  lstatSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { localizeLinks, publishedDigest, upgradeEdition } from './edition-upgrade.js'

const receiptFile = 'archive-receipt.json'
const manifestFile = 'versions.json'
const json = (value) => JSON.stringify(value, null, 2) + '\n'
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')
const versionPath = (dist, version) => join(dist, 'v', version)

function directory(path) {
  if (!lstatSync(path).isDirectory()) throw Error('Expected directory ' + path)
}

function read(path) {
  if (!lstatSync(path).isFile()) throw Error('Expected regular file ' + path)
  return readFileSync(path)
}

function validVersion(version) {
  return (
    typeof version === 'string' &&
    /^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/.test(version) &&
    version.split('.').every((part) => Number.isSafeInteger(Number(part)))
  )
}

function newestFirst(a, b) {
  const [x, y, z] = a.version.split('.').map(Number)
  const [i, j, k] = b.version.split('.').map(Number)
  return i - x || j - y || k - z
}

export function earlierEdition(version, preview) {
  return validVersion(version) && validVersion(preview) &&
    newestFirst({ version }, { version: preview }) > 0
}

function treeHash(root, { version, pages }) {
  directory(root)
  const hash = createHash('sha256')
  const files = new Set()
  function visit(prefix) {
    for (const name of readdirSync(join(root, prefix)).sort()) {
      const path = prefix + name
      const file = join(root, path)
      if (name.startsWith('.') || name.includes('\\'))
        throw Error('Unexpected archive path ' + file)
      if (lstatSync(file).isDirectory()) {
        hash.update(path + '/\0')
        visit(path + '/')
      } else {
        const bytes = read(file)
        hash.update(path + '\0' + bytes.length + '\0').update(bytes)
        files.add(path)
      }
    }
  }
  visit('')
  const digest = hash.digest('hex')
  const locale = publishedDigest(version, digest) === digest ? 'zh-Hans' : 'zh'
  const home = '/' + locale + '/'
  const required = [
    'LICENSE.txt',
    'llms.txt',
    'llms-full.txt',
    'sitemap.xml',
    'docs/search.json',
    locale + '/docs/search.json',
  ]
  const indexes = [...files]
    .filter((file) => /(^|\/)index\.html$/.test(file))
    .map((file) => '/' + file.slice(0, -'index.html'.length))
  if (
    !Array.isArray(pages) ||
    !isDeepStrictEqual([...pages].sort(), indexes.sort())
  )
    throw Error('Page list differs from ' + root)
  for (const path of ['/', home, '/docs/', home + 'docs/', '/std/', home + 'std/'])
    if (!pages.includes(path)) throw Error('Missing page ' + root + path)
  for (const path of pages)
    if (path !== '/' && path !== home) required.push(path.slice(1) + 'index.md')
  for (const path of required)
    if (!files.has(path)) throw Error('Missing archive file ' + join(root, path))
  for (const path of ['capabilities.json', 'std/examples.json'])
    if (JSON.parse(read(join(root, path))).compiler !== version)
      throw Error('Compiler differs in ' + join(root, path))
  return digest
}

// Receipts detect drift in a trusted build. Authenticate the original build
// separately before passing its directory to the offline importer.
function inspect(dist) {
  directory(resolve(dist))
  directory(join(dist, 'v'))
  const bytes = read(join(dist, manifestFile))
  const manifest = JSON.parse(bytes)
  const { format, preview, versions } = manifest
  if (
    format !== 1 ||
    manifest.default !== null ||
    !validVersion(preview) ||
    !Array.isArray(versions) ||
    versions[0]?.version !== preview
  )
    throw Error('Invalid preview manifest in ' + dist)
  const trees = {}
  for (const [index, entry] of versions.entries()) {
    const { version, path, status } = entry
    if (
      !validVersion(version) ||
      path !== '/v/' + version + '/' ||
      status !== (index ? 'archive' : 'preview') ||
      (index && newestFirst(versions[index - 1], entry) >= 0)
    )
      throw Error('Invalid edition in ' + dist)
    trees[version] = treeHash(versionPath(dist, version), entry)
  }
  const names = readdirSync(join(dist, 'v')).sort()
  if (!isDeepStrictEqual(names, Object.keys(trees).sort()))
    throw Error('Unlisted edition in ' + dist)
  return { manifest, receipt: { format: 1, manifestSha256: sha256(bytes), trees } }
}

export function writeArchiveReceipt(dist) {
  const { receipt } = inspect(dist)
  writeFileSync(join(dist, receiptFile), json(receipt), { flag: 'wx' })
}

function verified(dist) {
  const state = inspect(dist)
  const expected = JSON.parse(read(join(dist, receiptFile)))
  if (!isDeepStrictEqual(expected, state.receipt))
    throw Error('Archive receipt mismatch in ' + dist)
  return state
}

function install(dist, stage, sources) {
  const backup = join(stage, 'previous-receipt.json')
  const installed = []
  let replaced = false
  writeFileSync(backup, read(join(dist, receiptFile)))
  try {
    for (const version of sources.keys()) {
      const target = versionPath(dist, version)
      if (lstatSync(target, { throwIfNoEntry: false }))
        throw Error('Cannot replace archived version ' + version)
      renameSync(join(stage, version), target)
      installed.push(version)
    }
    renameSync(join(stage, receiptFile), join(dist, receiptFile))
    replaced = true
    renameSync(join(stage, manifestFile), join(dist, manifestFile))
  } catch (error) {
    if (replaced) renameSync(backup, join(dist, receiptFile))
    for (const version of installed)
      renameSync(versionPath(dist, version), join(stage, version))
    throw error
  }
}

export function preserveArchives(dist, previousDists) {
  if (!Array.isArray(previousDists) || !previousDists.length)
    throw Error(
      'Usage: node scripts/archives.js <previous-dist> [<earlier-dist> ...]',
    )
  const { manifest, receipt } = verified(dist)
  const { versions } = manifest
  const sources = new Map()
  for (const previous of previousDists) {
    const prior = verified(previous)
    for (const { version, path, pages } of prior.manifest.versions) {
      const entry = { version, path, status: 'archive', pages }
      if (newestFirst(entry, versions[0]) <= 0)
        throw Error('Expected an earlier version than ' + manifest.preview)
      const original = prior.receipt.trees[version]
      const hash = publishedDigest(version, original)
      const upgrade = hash !== original
      if (upgrade) entry.pages = pages.map(localizeLinks)
      const existing = versions.find((item) => item.version === version)
      if (existing) {
        if (
          hash !== receipt.trees[version] ||
          !isDeepStrictEqual(existing, entry)
        )
          throw Error('Cannot replace archived version ' + version)
        continue
      }
      sources.set(version, { path: versionPath(previous, version), upgrade })
      versions.push(entry)
      receipt.trees[version] = hash
    }
  }
  if (!sources.size) return manifest
  versions.sort(newestFirst)

  // Validate every source before installing anything. Stage outside dist so
  // temporary files cannot be published alongside the site.
  const stage = mkdtempSync(join(dirname(resolve(dist)), '.panda-archives-'))
  try {
    const trees = {}
    for (const entry of versions) {
      const { version } = entry
      trees[version] = receipt.trees[version]
      if (!sources.has(version)) continue
      const target = join(stage, version)
      const source = sources.get(version)
      cpSync(source.path, target, {
        recursive: true,
        force: false,
        errorOnExist: true,
      })
      if (source.upgrade) upgradeEdition(target)
      if (treeHash(target, entry) !== trees[version])
        throw Error('Archive changed during copy of ' + version)
    }
    const bytes = json(manifest)
    writeFileSync(join(stage, manifestFile), bytes)
    writeFileSync(
      join(stage, receiptFile),
      json({ format: 1, manifestSha256: sha256(bytes), trees }),
    )
    install(dist, stage, sources)
  } finally {
    rmSync(stage, { recursive: true, force: true })
  }
  return manifest
}

if (import.meta.main) {
  const { versions } = preserveArchives('dist', process.argv.slice(2))
  const names = versions.map((entry) => entry.version)
  console.log('Documentation versions ' + names.join(', '))
}

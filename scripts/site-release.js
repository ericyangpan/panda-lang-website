import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import { earlierEdition, preserveArchives } from './archives.js'
import { publishedDigest, sourceDigest } from './edition-upgrade.js'
import upgrades from '../release/edition-upgrades.json' with { type: 'json' }
import { checkBundle } from './bundle.js'
import { evidence } from './verification.js'
import { checkCompatibility } from './installer-compatibility.js'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const json = (path) => JSON.parse(readFileSync(path, 'utf8'))
const hash = (path) => createHash('sha256').update(readFileSync(path)).digest('hex')
const sha = /^[a-f0-9]{40}$/
const npm = (cwd, ...args) =>
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], { cwd, stdio: 'inherit' })

export function checkBaseline(release, verified, current, files) {
  assert.equal(release.format, 1)
  assert.equal(release.verificationScope, 'cross-platform')
  assert.equal(release.compilerVersion, current.compiler, 'Compiler version changed')
  assert.deepEqual(current, verified, 'Compiler inputs changed. Use a verified compiler candidate.')
  for (const name of ['capabilities.json', 'std/examples.json']) {
    assert.equal(files[name], release.website.entrypointSha256[name], 'Changed ' + name)
  }
}

// A published preview may be newer than the last joint candidate. Pin the
// final tree of every retired edition, including independent previews.
export function checkArchives(release, archives, preview) {
  const current = release.compilerVersion
  const { editions } = release.website
  assert(Object.hasOwn(editions, current), 'Missing release edition')
  if (current !== preview)
    assert(Object.hasOwn(archives, current), 'Missing last published release edition')
  for (const [version, digest] of Object.entries(editions)) {
    if (version !== current)
      assert.equal(archives[version]?.sha256, publishedDigest(version, digest), 'Changed release archive ' + version)
  }
  for (const [version, pin] of Object.entries(archives)) {
    assert(earlierEdition(version, preview), 'Invalid archive version ' + version)
    assert(Object.hasOwn(editions, version) || earlierEdition(current, version),
      'Unexpected pre-release archive ' + version)
    assert.deepEqual(Object.keys(pin).sort(), ['sha256', 'website'])
    assert.match(pin.website, sha)
    assert.match(pin.sha256, /^[a-f0-9]{64}$/)
    if (Object.hasOwn(upgrades, version))
      assert.equal(pin.sha256, upgrades[version].publishedSha256, 'Expected published digest for ' + version)
  }
}

export function checkProduction(baseline, live) {
  assert.deepEqual(live, baseline, 'The deployed compiler changed. Refresh the release baseline.')
}

// A joint build carries its sources in ecosystem.json. An independent
// preview carries its own verified sources alongside an older release.
export function previewIdentity(compilerVersion, release, preview) {
  const source = preview ?? release
  assert.equal(source.compilerVersion, compilerVersion, 'Missing matching preview source revisions')
  const previewSources = source.sourceRevisions
  for (const key of ['compiler', 'website', 'tooling']) assert.match(previewSources[key], sha)
  return { compilerVersion, previewSources }
}

export function checkPreview(preview, verified, current, files) {
  previewIdentity(current.compiler, preview)
  assert.deepEqual(current, verified, 'Preview inputs differ from the verified website commit')
  for (const name of catalogs)
    assert.equal(files[name], preview.entrypointSha256[name], 'Changed ' + name)
}

const catalogs = ['capabilities.json', 'std/examples.json', 'cookbook/examples.json']
const entrypoints = [...catalogs,
  'llms.txt', 'llms-full.txt', 'versions.json', 'install.sh']
const hashes = (dir, names = entrypoints) =>
  Object.fromEntries(names.map(name => [name, hash(join(dir, name))]))

// Rebuild only reviewed historical snapshots. The importer checks the actual
// tree and page list, then the pinned release digest binds them to production.
function addArchive(version, revision, digest, validate) {
  assert.match(revision, sha)
  const dir = mkdtempSync(join(tmpdir(), 'panda-edition-'))
  try {
    git('worktree', 'add', '--detach', dir, revision)
    try {
      npm(dir, 'ci', '--ignore-scripts', '--prefer-offline', '--no-audit', '--no-fund')
      npm(dir, 'run', 'build')
      const source = join(dir, 'dist')
      assert.deepEqual(json(join(source, 'archive-receipt.json')).trees, { [version]: sourceDigest(version, digest) },
        'Archived documentation changed for ' + version)
      validate?.(source)
      preserveArchives('dist', [source])
      assert.equal(json('dist/archive-receipt.json').trees[version], digest,
        'Published documentation changed for ' + version)
    } finally {
      git('worktree', 'remove', '--force', dir)
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

export function inventory(root) {
  const rows = []
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (entry.isDirectory()) continue
    assert(entry.isFile(), 'Unexpected site entry ' + entry.name)
    const file = join(entry.parentPath, entry.name)
    const name = relative(root, file).replaceAll('\\', '/')
    if (name !== 'site.json') rows.push([name, hash(file)])
  }
  rows.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  return {
    files: rows.length,
    sha256: createHash('sha256').update(JSON.stringify(rows)).digest('hex'),
  }
}

function clean() {
  assert.equal(git('status', '--porcelain', '--untracked-files=all'), '', 'Expected a clean website checkout')
  return git('rev-parse', 'HEAD')
}

export function updatedPreview(report, revision, current, files) {
  assert.equal(report.strict, true)
  assert.deepEqual(report.verification, current)
  assert.equal(report.website.revision, revision, 'Run strict verification at this website commit')
  const sourceRevisions = {}
  for (const key of ['website', 'compiler', 'tooling']) {
    assert.equal(report[key].dirty, false)
    sourceRevisions[key] = report[key].revision
  }
  const preview = { compilerVersion: current.compiler, sourceRevisions, entrypointSha256: files }
  checkPreview(preview, report.verification, current, files)
  return preview
}

function pinPreview(path) {
  const revision = clean()
  const report = json(path)
  const current = evidence()
  assert.deepEqual(json('verification.json'), current)
  const release = json('release/ecosystem.json')
  assert.notEqual(release.compilerVersion, current.compiler)
  checkArchives(release, json('release/archives.json'), current.compiler)
  checkCompatibility()
  npm('.', 'run', 'build')
  const file = 'release/preview.json'
  const preview = updatedPreview(report, revision, current, hashes('dist', catalogs))
  assert.equal(clean(), revision)
  writeFileSync(file, JSON.stringify(preview, null, 2) + '\n')
}

export function packageSite() {
  const revision = clean()
  checkCompatibility()
  npm('.', 'test')
  const release = json('release/ecosystem.json')
  const archives = json('release/archives.json')
  const source = release.sourceRevisions.website
  assert.match(source, sha)
  const verified = JSON.parse(git('show', source + ':verification.json'))
  const current = evidence()
  checkArchives(release, archives, current.compiler)
  let preview
  if (current.compiler === release.compilerVersion) {
    checkBaseline(release, verified, current, hashes('dist'))
  } else {
    preview = json('release/preview.json')
    const { website } = preview.sourceRevisions
    assert.match(website, sha)
    checkPreview(preview, JSON.parse(git('show', website + ':verification.json')), current, hashes('dist'))
  }
  for (const [version, pin] of Object.entries(archives)) {
    addArchive(version, pin.website, pin.sha256, dir => {
      if (version !== release.compilerVersion) return
      const previous = JSON.parse(git('show', pin.website + ':verification.json'))
      checkBaseline(release, verified, previous, hashes(dir, ['capabilities.json', 'std/examples.json']))
    })
  }
  copyFileSync('release/ecosystem.json', 'dist/ecosystem.json')
  const record = writeSiteRecord('dist', revision, preview)
  assert.equal(clean(), revision, 'Checkout changed during build')
  console.log('Website', revision, '·', record.files, 'files ·', record.sha256)
  return resolve('dist')
}

export function writeSiteRecord(root, revision, preview) {
  const release = json(join(root, 'ecosystem.json'))
  const record = {
    format: 1,
    website: revision,
    ...previewIdentity(json(join(root, 'versions.json')).preview, release, preview),
    compilerRelease: {
      compilerVersion: release.compilerVersion,
      url: '/ecosystem.json', sha256: hash(join(root, 'ecosystem.json')),
    },
    editions: json(join(root, 'archive-receipt.json')).trees,
    entrypointSha256: hashes(root),
    ...checkBundle(root),
    ...inventory(root),
  }
  writeFileSync(join(root, 'site.json'), JSON.stringify(record, null, 2) + '\n', { flag: 'wx' })
  return record
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  if (!args.length) packageSite()
  else if (args.length === 2 && args[0] === '--pin-preview') pinPreview(args[1])
  else throw Error('Expected no arguments or --pin-preview path/to/docs-verification.json')
}

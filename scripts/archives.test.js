import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { preserveArchives, writeArchiveReceipt } from './archives.js'

const script = join(import.meta.dirname, 'archives.js')
const read = (path) => JSON.parse(readFileSync(path))
const edition = (dist, version) => join(dist, 'v', version)
const manifest = (dist) => join(dist, 'versions.json')
const receipt = (dist) => join(dist, 'archive-receipt.json')

function workspace(t) {
  const root = mkdtempSync(join(tmpdir(), 'panda-archives-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  return root
}

function put(file, value) {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, value)
}

function build(dist, version, content = version) {
  const dir = edition(dist, version)
  const pages = ['/', '/zh-Hans/', '/docs/', '/zh-Hans/docs/', '/std/', '/zh-Hans/std/']
  if (version === '0.25.0') pages.push('/docs/new/', '/zh-Hans/docs/new/')
  for (const path of pages) {
    put(join(dir, path, 'index.html'), path + content)
    if (path !== '/' && path !== '/zh-Hans/')
      put(join(dir, path, 'index.md'), path + content)
  }
  for (const file of [
    'LICENSE.txt',
    'llms.txt',
    'llms-full.txt',
    'sitemap.xml',
    'assets/font.woff2',
    'docs/search.json',
    'zh-Hans/docs/search.json',
    '404.html',
    'app.js',
  ])
    put(join(dir, file), file + content)
  put(join(dir, 'demos/hello.wasm'), Buffer.from([0, 255, 127, content.length]))
  for (const file of ['capabilities.json', 'std/examples.json'])
    put(join(dir, file), JSON.stringify({ compiler: version }))
  for (const path of ['index.html', 'next/index.html', '_headers', '_redirects'])
    put(join(dist, path), path + content)
  const path = '/v/' + version + '/'
  put(
    manifest(dist),
    JSON.stringify({
      format: 1,
      preview: version,
      default: null,
      versions: [{ version, path, status: 'preview', pages }],
    }),
  )
  writeArchiveReceipt(dist)
  return dist
}

function snapshot(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((file) => file.isFile())
    .map((file) => join(file.parentPath, file.name))
    .sort()
    .map((path) => [path.slice(dir.length), readFileSync(path)])
}

test('offline CLI retains complete editions and only imports pinned trees', (t) => {
  const cwd = workspace(t)
  const current = build(join(cwd, 'dist'), '0.25.0')
  const prior = build(join(cwd, 'old dist'), '0.24.0')
  const first = read(manifest(current))
  const second = read(manifest(prior)).versions[0]
  const initial = snapshot(edition(current, first.preview))
  put(join(prior, 'unrelated.txt'), 'private')
  const saved = snapshot(prior)
  const run = () => execFileSync(process.execPath, [script, prior], { cwd })
  run()
  assert.deepEqual(read(manifest(current)), {
    ...first,
    versions: [first.versions[0], { ...second, status: 'archive' }],
  })
  assert.deepEqual(snapshot(edition(current, first.preview)), initial)
  assert.deepEqual(
    snapshot(edition(current, second.version)),
    snapshot(edition(prior, second.version)),
  )
  assert.deepEqual(snapshot(prior), saved)
  assert(!readdirSync(current).includes('unrelated.txt'))
  for (const path of ['index.html', 'next/index.html', '_headers', '_redirects'])
    assert.equal(readFileSync(join(current, path), 'utf8'), path + first.preview)
  const hashes = read(receipt(current))
  assert.match(hashes.manifestSha256, /^[a-f0-9]{64}$/)
  assert.equal(
    hashes.trees[second.version],
    read(receipt(prior)).trees[second.version],
  )
  const result = snapshot(current)
  run()
  assert.deepEqual(snapshot(current), result)
})

test('history is cumulative, deterministic, and ordered by numeric version', (t) => {
  const cwd = workspace(t)
  const current = build(join(cwd, 'dist'), '0.25.0')
  const previous = build(join(cwd, 'previous'), '0.10.0')
  const oldest = build(join(cwd, 'oldest'), '0.9.0')
  const other = build(join(cwd, 'other'), '0.25.0')
  preserveArchives(other, [oldest, previous])
  preserveArchives(previous, [oldest])
  const result = preserveArchives(current, [previous, oldest])
  assert.deepEqual(
    result.versions.map((entry) => entry.version),
    ['0.25.0', '0.10.0', '0.9.0'],
  )
  assert.deepEqual(snapshot(current), snapshot(other))
})

test('mismatched receipts and competing versions fail before changing the site', (t) => {
  const cwd = workspace(t)
  const current = build(join(cwd, 'dist'), '0.25.0')
  const prior = build(join(cwd, 'old'), '0.24.0')
  const changed = build(join(cwd, 'changed'), '0.24.0', 'rebuilt')
  const untouched = snapshot(current)
  assert.throws(() => preserveArchives(current, []), /Usage/)
  assert.throws(
    () => preserveArchives(current, [prior, changed]),
    /Cannot replace/,
  )
  assert.throws(() => preserveArchives(current, [current]), /earlier version/)
  assert.throws(() => preserveArchives(prior, [current]), /earlier version/)
  assert.deepEqual(snapshot(current), untouched)
  preserveArchives(current, [prior])
  const saved = snapshot(current)
  assert.throws(() => preserveArchives(current, [changed]), /Cannot replace/)
  assert.deepEqual(snapshot(current), saved)
  put(join(edition(current, '0.24.0'), 'app.js'), 'modified')
  assert.throws(() => preserveArchives(current, [prior]), /receipt mismatch/)
  assert.throws(() => writeArchiveReceipt(current), /EEXIST/)
})

test('extra, missing, or altered files and metadata are rejected', (t) => {
  const cwd = workspace(t)
  const current = build(join(cwd, 'dist'), '0.25.0')
  const untouched = snapshot(current)
  for (const [name, mutate] of Object.entries({
    altered: (dir) => put(join(dir, 'demos/hello.wasm'), 'different'),
    added: (dir) => put(join(dir, 'secret.txt'), 'private'),
    missing: (dir) => rmSync(join(dir, 'assets/font.woff2')),
    markdown: (dir) => rmSync(join(dir, 'zh-Hans/std/index.md')),
    compiler: (dir) =>
      put(join(dir, 'capabilities.json'), '{"compiler":"0.99.0"}'),
    manifest: (_, dist) =>
      put(manifest(dist), JSON.stringify(read(manifest(dist)), null, 4)),
    receipt: (_, dist) => rmSync(receipt(dist)),
    omitted: (_, dist) => mkdirSync(edition(dist, '0.22.0')),
  })) {
    const prior = build(join(cwd, name), '0.24.0')
    mutate(edition(prior, '0.24.0'), prior)
    assert.throws(() => preserveArchives(current, [prior]), Error, name)
    assert.deepEqual(snapshot(current), untouched)
  }
})

test('unsafe versions, paths, statuses and symlinks are never followed', (t) => {
  const cwd = workspace(t)
  const current = build(join(cwd, 'dist'), '0.25.0')
  const prior = build(join(cwd, 'prior'), '0.24.0')
  const original = readFileSync(manifest(prior))
  for (const property of [
    { version: '../escape' },
    { version: '0.024.0' },
    { path: '/v/../../' },
    { pages: ['/../'] },
    { status: 'stable' },
  ]) {
    const metadata = JSON.parse(original)
    Object.assign(metadata.versions[0], property)
    metadata.preview = metadata.versions[0].version
    put(manifest(prior), JSON.stringify(metadata))
    assert.throws(() => preserveArchives(current, [prior]), /Invalid|Page list/)
  }
  put(manifest(prior), original)
  for (const path of [
    prior,
    manifest(prior),
    receipt(prior),
    join(prior, 'v'),
    edition(prior, '0.24.0'),
    join(edition(prior, '0.24.0'), 'assets'),
    join(edition(prior, '0.24.0'), 'app.js'),
    join(current, 'v'),
    manifest(current),
    receipt(current),
  ]) {
    const outside = join(cwd, 'outside')
    renameSync(path, outside)
    symlinkSync(outside, path)
    assert.throws(
      () => preserveArchives(current, [prior]),
      /Expected directory|Expected regular file/,
    )
    rmSync(path)
    renameSync(outside, path)
  }
  assert.deepEqual(readdirSync(join(current, 'v')), ['0.25.0'])
})

test('a failed metadata update rolls back newly installed editions', (t) => {
  if (!process.getuid?.()) return t.skip('Requires unprivileged POSIX permissions')
  const cwd = workspace(t)
  const current = build(join(cwd, 'dist'), '0.25.0')
  const prior = build(join(cwd, 'prior'), '0.24.0')
  const saved = snapshot(current)
  // dist/v is writable, but the two root metadata files cannot be replaced.
  chmodSync(current, 0o555)
  try {
    assert.throws(() => preserveArchives(current, [prior]), /EACCES|EPERM/)
  } finally {
    chmodSync(current, 0o755)
  }
  assert.deepEqual(snapshot(current), saved)
  assert.deepEqual(readdirSync(cwd).sort(), ['dist', 'prior'])
})

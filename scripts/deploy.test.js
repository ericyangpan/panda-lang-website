import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spawnSync } from 'node:child_process'
import { checkUpgrade } from './bundle.js'
import upgrades from '../release/edition-upgrades.json' with { type: 'json' }
import { checkPromotion, deployment, uploadedVersion } from './deploy.js'

const compiler = '0.25.0'
const revision = 'a'.repeat(40)
const manifest = {
  format: 1,
  channel: 'development',
  verificationScope: 'cross-platform',
  compilerVersion: compiler,
  sourceRevisions: { website: revision },
}
const options = (change, args = []) =>
  deployment({ ...manifest, ...change }, compiler, revision, args)

test('only a matching cross-platform candidate can be deployed', () => {
  assert.deepEqual(options({}), { dry: false, local: false })
  for (const change of [
    { format: 2 },
    { channel: 'stable' },
    { compilerVersion: '0.19.0' },
    { sourceRevisions: { website: 'b'.repeat(40) } },
    { verificationScope: undefined },
    { verificationScope: 'local' },
  ]) assert.throws(() => options(change))
  assert.throws(() => options({}, ['--assets', 'dist']))
})

test('a single host is allowed for an explicit dry run only', () => {
  const local = { verificationScope: 'local' }
  assert.throws(() => options(local, ['--local']))
  assert.throws(() => options(local, ['--dry-run']))
  assert.deepEqual(options(local, ['--dry-run', '--local']), { dry: true, local: true })
})

test('promoting a candidate with the current site requires an exact, newer cross-platform record', () => {
  const previous = { compilerVersion: '0.24.0' }
  const installer = { version: compiler }
  const pinned = structuredClone(manifest)
  checkPromotion(manifest, pinned, previous, installer)
  for (const compilerVersion of [compiler, '0.26.0', 'invalid'])
    assert.throws(() => checkPromotion(manifest, pinned, { compilerVersion }, installer))
  for (const change of [{ kits: {} }, { sourceRevisions: { website: 'b'.repeat(40) } }])
    assert.throws(() => checkPromotion(manifest, { ...pinned, ...change }, previous, installer))
  const local = { ...manifest, verificationScope: 'local' }
  assert.throws(() => checkPromotion(local, local, previous, installer))
  assert.throws(() => checkPromotion(manifest, pinned, previous, { version: '0.24.0' }))
})

test('only a complete main revision can supersede the live site', () => {
  const live = { website: revision, editions: { '0.24.0': 'a', '0.25.0': 'b' }, tasks: 100 }
  const next = { website: 'b'.repeat(40), compilerVersion: '0.25.3', tasks: 100,
    editions: { ...live.editions, '0.25.3': 'c' } }
  checkUpgrade(live, next, next.website)
  assert.throws(() => checkUpgrade(live, next, revision))
  for (const change of [{ tasks: 99 }, { editions: {} },
    { editions: { ...next.editions, '0.25.0': 'changed' } }])
    assert.throws(() => checkUpgrade(live, { ...next, ...change }, next.website))
})

test('archived editions accept only the pinned, one-way publishing change', () => {
  const record = (version, digest) => ({
    website: revision, compilerVersion: '0.25.3', tasks: 100, editions: { [version]: digest },
  })
  for (const [version, { sourceSha256, publishedSha256 }] of Object.entries(upgrades)) {
    const old = record(version, sourceSha256)
    const updated = record(version, publishedSha256)
    checkUpgrade(old, updated, revision)
    checkUpgrade(updated, updated, revision)
    assert.throws(() => checkUpgrade(updated, old, revision), /Archive changed/)
    assert.throws(() => checkUpgrade(old, record(version, '0'.repeat(64)), revision), /Archive changed/)
    assert.throws(() => checkUpgrade(record(version, '0'.repeat(64)), updated, revision), /Archive changed/)
  }
})

test('only activate a uniquely identified upload to the website Worker', () => {
  const upload = { type: 'version-upload', worker_name: 'panda-lang-website',
    version_id: '01234567-89ab-cdef-0123-456789abcdef' }
  const line = JSON.stringify(upload)
  assert.equal(uploadedVersion('{}\n' + line + '\n'), upload.version_id)
  for (const invalid of ['{}', line + '\n' + line, line.replace('website', 'other'),
    JSON.stringify({ ...upload, version_id: null })])
    assert.throws(() => uploadedVersion(invalid))
})

test('a Wrangler upload requires a packaged release while local preview remains available', () => {
  const run = command => spawnSync(process.execPath, ['scripts/release-guard.js'], {
    env: { ...process.env, WRANGLER_COMMAND: command, PANDA_SITE_PACKAGE: '' },
  }).status
  assert.equal(run('dev'), 0)
  assert.notEqual(run('deploy'), 0)
  assert.notEqual(run('versions upload'), 0)
})

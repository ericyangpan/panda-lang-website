import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  checkArchives, checkBaseline, checkPreview, checkProduction, inventory, previewIdentity, updatedPreview,
} from './site-release.js'
import { checkCompatibility } from './installer-compatibility.js'
import { siteOptions } from './deploy.js'
import upgrades from '../release/edition-upgrades.json' with { type: 'json' }

const inputs = {
  compiler: '1.2.0',
  sha256: { catalog: 'A', programs: 'B', browser: 'C', grammar: 'D', verifier: 'E' },
}
const files = { 'capabilities.json': 'catalog', 'std/examples.json': 'examples' }
const release = {
  format: 1,
  compilerVersion: inputs.compiler,
  verificationScope: 'cross-platform',
  website: { editions: { '1.2.0': 'current', '1.1.0': 'f'.repeat(64) }, entrypointSha256: files },
}
const archives = { '1.1.0': { website: 'a'.repeat(40), sha256: 'f'.repeat(64) } }

test('standalone publishing only accepts the site or a dry run', () => {
  assert.deepEqual(siteOptions([]), { dry: false })
  assert.deepEqual(siteOptions(['--dry-run']), { dry: true })
  for (const args of [['--local'], ['--assets', 'dist'], ['--dry-run', '--dry-run']])
    assert.throws(() => siteOptions(args))
})

test('site edits can ship without changing the verified compiler inputs', () => {
  checkBaseline(release, inputs, structuredClone(inputs), { ...files, 'llms.txt': 'updated' })
  for (const key of Object.keys(inputs.sha256)) {
    const changed = structuredClone(inputs)
    changed.sha256[key] = 'updated'
    assert.throws(() => checkBaseline(release, inputs, changed, files))
  }
  for (const file of Object.keys(files))
    assert.throws(() => checkBaseline(release, inputs, inputs, { ...files, [file]: 'new' }))
  for (const change of [{ compilerVersion: '1.3.0' }, { verificationScope: 'local' }])
    assert.throws(() => checkBaseline({ ...release, ...change }, inputs, inputs, files))
})

test('release archives and former independent previews keep their final published trees', () => {
  checkArchives(release, archives, '1.2.0')
  const last = { website: 'b'.repeat(40), sha256: 'd'.repeat(64) }
  const history = { ...archives, '1.2.0': last, '1.2.1': { ...last, website: 'c'.repeat(40) } }
  checkArchives(release, history, '1.3.0')
  for (const invalid of [
    archives, { '1.2.0': last }, { ...history, '1.1.0': last },
    { ...history, '1.3.0': last }, { ...history, '1.0.0': last },
    { ...history, '1.2.1': { ...last, website: 'main' } },
    { ...history, '1.2.1': { ...last, sha256: 'unverified' } },
  ]) assert.throws(() => checkArchives(release, invalid, '1.3.0'))
})

test('localized archives use published digests while their source builds retain the originals', () => {
  const history = {}
  const editions = {}
  for (const [version, entry] of Object.entries(upgrades)) {
    editions[version] = entry.sourceSha256
    history[version] = { website: 'c'.repeat(40), sha256: entry.publishedSha256 }
  }
  const baseline = { compilerVersion: '0.25.0', website: { editions } }
  checkArchives(baseline, history, '0.26.0')
  for (const [version, entry] of Object.entries(upgrades)) {
    const invalid = structuredClone(history)
    invalid[version].sha256 = entry.sourceSha256
    assert.throws(() => checkArchives(baseline, invalid, '0.26.0'))
    editions[version] = entry.publishedSha256
  }
  checkArchives(baseline, history, '0.26.0')
})

test('stale website checkouts cannot replace a newer compiler release', () => {
  checkProduction(release, structuredClone(release))
  assert.throws(() => checkProduction(release, { ...release, compilerVersion: '1.3.0' }))
  assert.throws(() => checkProduction(release, { ...release, website: {} }))
})

test('the site digest covers every asset except its own receipt', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'site-inventory-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  writeFileSync(join(root, 'index.html'), 'Panda')
  const before = inventory(root)
  assert.equal(before.files, 1)
  writeFileSync(join(root, 'site.json'), JSON.stringify(before))
  assert.deepEqual(inventory(root), before)
  writeFileSync(join(root, 'index.html'), '.Panda')
  assert.notEqual(inventory(root).sha256, before.sha256)
})

test('joint and standalone site records identify the exact compiler behind the preview', () => {
  const sourceRevisions = { website: 'a'.repeat(40), compiler: 'b'.repeat(40), tooling: 'c'.repeat(40) }
  const joint = { ...release, sourceRevisions }
  const independent = {
    compilerVersion: '1.3.0', sourceRevisions: { ...sourceRevisions, compiler: 'd'.repeat(40) },
  }
  assert.deepEqual(previewIdentity(joint.compilerVersion, joint), {
    compilerVersion: joint.compilerVersion, previewSources: sourceRevisions,
  })
  assert.deepEqual(previewIdentity(independent.compilerVersion, joint, independent), {
    compilerVersion: independent.compilerVersion, previewSources: independent.sourceRevisions,
  })
  assert.throws(() => previewIdentity(independent.compilerVersion, joint))
  for (const key of Object.keys(sourceRevisions)) {
    const invalid = { ...joint, sourceRevisions: { ...sourceRevisions, [key]: 'main' } }
    assert.throws(() => previewIdentity(joint.compilerVersion, invalid))
  }
})

test('a preview requires matching verification inputs and all three catalogs', () => {
  const sourceRevisions = { website: 'a'.repeat(40), compiler: 'b'.repeat(40), tooling: 'c'.repeat(40) }
  const entrypointSha256 = { ...files, 'cookbook/examples.json': 'tasks' }
  const preview = { sourceRevisions, compilerVersion: inputs.compiler, entrypointSha256 }
  checkPreview(preview, inputs, inputs, entrypointSha256)
  assert.throws(() => checkPreview(preview, inputs, { ...inputs, sha256: {} }, entrypointSha256))
  for (const key of Object.keys(entrypointSha256))
    assert.throws(() => checkPreview(preview, inputs, inputs, { ...entrypointSha256, [key]: 'changed' }))
})

test('Mac compatibility requires the reviewed installer and exact example sources', () => {
  const result = checkCompatibility()
  for (const edit of [
    { version: '0.0.0' }, { sha256: 'old' }, { programsSha256: 'unrelated' },
    { sourceOnlyExamples: ['unknown'] }, { sourceOnlyDemos: ['calls', 'calls'] },
  ]) assert.throws(() => checkCompatibility({ ...result, ...edit }))
})

test('a preview binds a clean strict receipt to the current content commit', () => {
  const sourceRevisions = { website: 'a'.repeat(40), compiler: 'b'.repeat(40), tooling: 'c'.repeat(40) }
  const report = { strict: true, verification: inputs }
  for (const [name, revision] of Object.entries(sourceRevisions))
    report[name] = { revision, dirty: false }
  const entrypointSha256 = { ...files, 'cookbook/examples.json': 'tasks' }
  const pins = updatedPreview(report, sourceRevisions.website, inputs, entrypointSha256)
  assert.deepEqual(pins, { compilerVersion: inputs.compiler, sourceRevisions, entrypointSha256 })
  for (const edit of [
    { strict: false }, { verification: {} }, { website: report.tooling },
    { compiler: { ...report.compiler, dirty: true } }, { tooling: { revision: 'main', dirty: false } },
  ]) assert.throws(() => updatedPreview({ ...report, ...edit }, sourceRevisions.website, inputs, entrypointSha256))
})

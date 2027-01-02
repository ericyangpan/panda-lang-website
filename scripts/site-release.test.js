import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  checkBaseline, checkPreview, checkProduction, inventory, previewIdentity, updatedPreview,
} from './site-release.js'
import { checkCompatibility } from './installer-compatibility.js'
import { siteOptions } from './deploy.js'

const inputs = {
  compiler: '1.2.0',
  sha256: { catalog: 'A', programs: 'B', browser: 'C', grammar: 'D', verifier: 'E' },
}
const files = { 'capabilities.json': 'catalog', 'std/examples.json': 'examples' }
const release = {
  format: 1,
  compilerVersion: inputs.compiler,
  verificationScope: 'cross-platform',
  website: { editions: { '1.2.0': 'current', '1.1.0': 'previous' }, entrypointSha256: files },
}
const archives = { '1.1.0': 'a'.repeat(40) }

test('standalone publishing only accepts the site or a dry run', () => {
  assert.deepEqual(siteOptions([]), { dry: false })
  assert.deepEqual(siteOptions(['--dry-run']), { dry: true })
  for (const args of [['--local'], ['--assets', 'dist'], ['--dry-run', '--dry-run']])
    assert.throws(() => siteOptions(args))
})

test('site edits can ship without changing the verified compiler inputs', () => {
  checkBaseline(release, archives, inputs, structuredClone(inputs), { ...files, 'llms.txt': 'updated' })
  for (const key of Object.keys(inputs.sha256)) {
    const changed = structuredClone(inputs)
    changed.sha256[key] = 'updated'
    assert.throws(() => checkBaseline(release, archives, inputs, changed, files))
  }
  for (const file of Object.keys(files))
    assert.throws(() => checkBaseline(release, archives, inputs, inputs, { ...files, [file]: 'new' }))
  for (const change of [{ compilerVersion: '1.3.0' }, { verificationScope: 'local' }])
    assert.throws(() => checkBaseline({ ...release, ...change }, archives, inputs, inputs, files))
  for (const invalid of [{}, { '1.1.0': 'main' }, { ...archives, '1.0.0': 'b'.repeat(40) }])
    assert.throws(() => checkBaseline(release, invalid, inputs, inputs, files))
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
  const baseline = { website: 'd'.repeat(40), sha256: 'e'.repeat(64) }
  const entrypointSha256 = { ...files, 'cookbook/examples.json': 'tasks' }
  const pins = updatedPreview(report, sourceRevisions.website, inputs, entrypointSha256, baseline)
  assert.deepEqual(pins, { compilerVersion: inputs.compiler, sourceRevisions, entrypointSha256, releaseEdition: baseline })
  for (const edit of [
    { strict: false }, { verification: {} }, { website: report.tooling },
    { compiler: { ...report.compiler, dirty: true } }, { tooling: { revision: 'main', dirty: false } },
  ]) assert.throws(() => updatedPreview({ ...report, ...edit }, sourceRevisions.website, inputs, entrypointSha256, baseline))
})

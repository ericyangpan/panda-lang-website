import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deployment } from './deploy.js'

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

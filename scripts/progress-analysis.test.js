import { test } from 'node:test'
import assert from 'node:assert/strict'
import { apiDiff, commitRange, gap, maturity, previousPoint } from '../public/progress-analysis.js'

test('API comparison handles reverse diffs, overloaded forms and effective contracts', () => {
  const entry = (name, ...forms) => ({ name, kind: 'function', forms })
  const form = { signature: 'run()' }
  const archive = {
    symbols: [entry('print', form), entry('std.io.run', form), entry('a', form), entry('b', form),
      entry('std.io.run', form, { signature: 'run(x)' }), entry('b', { ...form, uses: ['File'] }), entry('c', form)],
    versions: [{ version: 'a', ids: [0, 1, 2, 3] }, { version: 'b', ids: [0, 4, 5, 6] }],
  }
  const diff = apiDiff(archive, 'a', 'b')
  assert.deepEqual(diff.map(row => row.change), ['removed', 'contract', 'added', 'signature'])
  assert.equal(diff[3].module, 'std.io')
  assert.equal(apiDiff(archive, 'b', 'a')[0].change, 'added')
  assert.deepEqual(apiDiff(archive, 'b', 'b'), [])
  assert.equal(apiDiff(archive, 'missing', 'a'), null)
})

test('activity windows cross version boundaries without reclassifying old commits', () => {
  const data = { commits: [{ current: true, time: 1 }, { current: false, time: 86400 * 24 }] }
  assert.deepEqual(commitRange(data, ''), [data.commits[0]])
  assert.deepEqual(commitRange(data, '7', 30 * 86400000), [data.commits[1]])
  assert.equal(commitRange(data, '30', 30 * 86400000).length, 2)
})

test('unknown gates remain visible, extensions excluded and pending snapshots keep their baseline', () => {
  const groups = maturity([{ name: 'Names' }, { name: 'New area' }, { group: 'Development coverage' }])
  assert.deepEqual(groups.map(([key]) => key), ['programs', 'other'])
  const d = { version: 'c', timeline: [{ version: 'a' }, { version: 'b' }] }
  assert.equal(previousPoint(d).version, 'b')
  d.timeline.push({ version: 'c' })
  assert.equal(previousPoint(d).version, 'b')
  assert.equal(gap(null), null)
  assert.equal(gap({ hit: 7, total: 10 }), 3)
})

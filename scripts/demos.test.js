import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execute } from '../public/runtime.js'

import { demos } from './examples.js'
const cases = JSON.parse(readFileSync('examples/demos/cases.json', 'utf8'))
test('every interactive demo has an expected output', () => {
  assert.deepEqual([...new Set(cases.map(([name]) => name))].sort(), demos)
})
for (const [name, input, output] of cases) {
  test(name + ' ' + input, async () => {
    const wasm = readFileSync('public/demos/' + name + '.wasm')
    assert.equal(await execute(wasm, input), output)
  })
}

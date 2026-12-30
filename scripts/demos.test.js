import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execute } from '../public/runtime.js'

for (const [name, input, output] of [
  ['hello', 'Panda', 'Hello, Panda'],
  ['hello', '熊猫 🐼', 'Hello, 熊猫 🐼'],
  ['hello', '', 'Hello, '],
  ['square', '', '144\nOverflow'],
  ['loop', '', 'Apple\nPear\nPlum'],
]) {
  test(name + ' ' + input, async () => {
    const wasm = readFileSync('public/demos/' + name + '.wasm')
    assert.equal(await execute(wasm, input), output)
  })
}

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execute } from '../public/runtime.js'

for (const [name, input, output] of [
  ['first', '', 'Hello, Panda!'],
  ['calls', '', '8'],
  ['values', '', '3\n4'],
  ['labels', '', 'Panda'],
  ['lookup', '', 'Lin\nGuest'],
  ['countdown', '', '3\n2\n1'],
  ['ratio', '', '3\nNot exact'],
  ['validate', '', '72\nOut of range'],
  ['views', '', '2\n3\n5\n7\n9'],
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

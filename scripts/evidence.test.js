import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { evidence } from './verification.js'

test('verification record covers the current compiler-facing inputs', () => {
  assert.deepEqual(
    evidence(),
    JSON.parse(readFileSync('verification.json', 'utf8')),
    'Run panda verify-docs --sync with the matching compiler and tooling',
  )
})

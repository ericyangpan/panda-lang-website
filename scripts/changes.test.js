import assert from 'node:assert/strict'
import { test } from 'node:test'
import catalog from '../public/capabilities.json' with { type: 'json' }
import { changes, verifyCatalog } from './changes.js'

const symbol = (data, name) => data.symbols.find((s) => s.name === name)

test('same-version changes identify contracts, labels and overloads', () => {
  const next = structuredClone(catalog)
  symbol(next, 'std.math.sqrt').forbids = []
  symbol(next, 'std.fs.read').fails = []
  symbol(next, 'std.fs.read').uses = []
  const slice = symbol(next, 'Array.slice')
  slice.signature = slice.signature.replace('from:', 'start:')
  const view = symbol(next, 'View.get').additionalForms[0]
  view.signature = view.signature.replace('Option[Int]', 'Option[Byte]')
  assert.deepEqual(changes(catalog, next), [
    '~ Array.slice.signature "slice(*, from: Int, to: Int) -> Array[T]" -> "slice(*, start: Int, to: Int) -> Array[T]"',
    '~ View.get.additionalForms[0].signature "get(index: Int) -> Option[Int]" -> "get(index: Int) -> Option[Byte]"',
    '~ std.fs.read.fails ["std.fs.FileError"] -> []',
    '~ std.fs.read.uses ["FileSystem.Read"] -> []',
    '~ std.math.sqrt.forbids ["HeapAlloc"] -> []',
  ])
})

test('metadata and vocabulary comparisons ignore object key order', () => {
  const next = structuredClone(catalog)
  next.symbols.reverse()
  next.language = Object.fromEntries(Object.entries(next.language).reverse())
  assert.deepEqual(changes(catalog, next), [])
  symbol(next, 'Array.get').receiver = 'Array[Byte]'
  symbol(next, 'Array.get').mutable = true
  next.language.sourceExtension = '.pnd'
  next.limits.diagnostics++
  next.protocol = {}
  assert.deepEqual(changes(catalog, next), [
    '~ Array.get.mutable <missing> -> true',
    '~ Array.get.receiver "Array[T]" -> "Array[Byte]"',
    '~ language.sourceExtension ".panda" -> ".pnd"',
    '~ limits.diagnostics ' +
      catalog.limits.diagnostics +
      ' -> ' +
      next.limits.diagnostics,
    '~ protocol <missing> -> {}',
  ])
})

test('a matching final entry cannot hide a duplicate in either catalog', () => {
  const duplicate = structuredClone(catalog)
  duplicate.symbols.unshift({
    ...symbol(catalog, 'Array.get'),
    signature: 'obsolete',
  })
  for (const pair of [
    [duplicate, catalog],
    [catalog, duplicate],
  ])
    assert.throws(() => changes(...pair), /duplicate symbol Array\.get/)
})

test('incomplete and malformed reports cannot be verified or synced', () => {
  verifyCatalog(catalog, 'website')
  for (const [mutate, reason] of [
    [(c) => (c.ok = false), /unfiltered report/],
    [(c) => (c.filter = 'Array'), /unfiltered report/],
    [(c) => (c.symbols = []), /symbols/],
    [(c) => (c.symbols[0] = null), /symbols\[0\].name/],
    [(c) => (c.symbols[0].name = ' '), /symbols\[0\].name/],
    [(c) => delete c.language, /language/],
    [(c) => (c.language.sourceExtension = 'panda'), /language.sourceExtension/],
    [(c) => delete c.limits.inputBytes, /limits.inputBytes/],
    [(c) => c.language.reservedWords.push('fn'), /language.reservedWords/],
    [(c) => delete symbol(c, 'std.math.sqrt').forbids, /std.math.sqrt.forbids/],
    [(c) => (symbol(c, 'Array.get').signature = null), /Array.get.signature/],
    [
      (c) => delete symbol(c, 'View.get').additionalForms[0].fails,
      /additionalForms\[0\].fails/,
    ],
  ]) {
    const next = structuredClone(catalog)
    mutate(next)
    assert.throws(() => verifyCatalog(next, 'compiler'), reason)
  }
})

import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'

const text = (value) => typeof value === 'string' && value.trim().length > 0
const record = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

function index(catalog, side) {
  const symbols = new Map()
  assert(
    Array.isArray(catalog?.symbols) && catalog.symbols.length,
    side + ' catalog needs a nonempty symbols array',
  )
  assert(
    catalog.filter == null && catalog.ok !== false,
    side + ' catalog must be a successful, unfiltered report',
  )
  for (const [i, symbol] of catalog.symbols.entries()) {
    assert(
      text(symbol?.name),
      side + ' catalog has invalid symbols[' + i + '].name',
    )
    assert(
      !symbols.has(symbol.name),
      side + ' catalog has duplicate symbol ' + symbol.name,
    )
    symbols.set(symbol.name, symbol)
  }
  return symbols
}

// Include optional metadata added within the same compiler version.
export function changes(before, after) {
  const old = index(before, 'Previous')
  const current = index(after, 'Current')
  const diff = []
  const show = (value) => JSON.stringify(value) ?? '<missing>'
  function compare(path, a, b) {
    if (isDeepStrictEqual(a, b)) return
    if (record(a) && record(b)) {
      const keys = new Set([...Object.keys(a), ...Object.keys(b)])
      for (const key of [...keys].sort()) {
        if (!path && key === 'symbols') continue
        compare(
          path ? path + '.' + key : key,
          Object.hasOwn(a, key) ? a[key] : undefined,
          Object.hasOwn(b, key) ? b[key] : undefined,
        )
      }
    } else if (
      path.endsWith('.additionalForms') &&
      Array.isArray(a) &&
      Array.isArray(b)
    ) {
      for (let i = 0; i < Math.max(a.length, b.length); i++)
        compare(path + '[' + i + ']', a[i], b[i])
    } else {
      diff.push('~ ' + path + ' ' + show(a) + ' -> ' + show(b))
    }
  }
  for (const name of [...new Set([...old.keys(), ...current.keys()])].sort()) {
    const a = old.get(name)
    const b = current.get(name)
    if (!a) diff.push('+ ' + name + ' ' + b.signature)
    else if (!b) diff.push('- ' + name + ' ' + a.signature)
    else compare(name, a, b)
  }
  compare('', before, after)
  return diff
}

// A filtered or incomplete report must never replace the site's full catalog.
export function verifyCatalog(catalog, source) {
  const check = (ok, path) =>
    assert(ok, source + ': invalid or missing ' + path)
  const strings = (list, path, nonempty = false) =>
    check(
      Array.isArray(list) &&
        (!nonempty || list.length) &&
        list.every(text) &&
        new Set(list).size === list.length,
      path,
    )
  check(catalog?.ok === true && catalog.filter === null, 'unfiltered report')
  check(catalog.version === 1, 'report version')
  check(text(catalog.compiler), 'compiler')
  strings(catalog.targets, 'targets', true)
  for (const key of ['collectionLength', 'diagnostics', 'inputBytes']) {
    const value = catalog.limits?.[key]
    check(Number.isSafeInteger(value) && value > 0, 'limits.' + key)
  }
  const language = catalog.language
  check(record(language), 'language metadata for editor grammars')
  for (const key of ['sourceExtension', 'lineComment', 'stringDelimiter'])
    check(text(language[key]), 'language.' + key)
  check(
    language.sourceExtension.startsWith('.') && language.sourceExtension.length > 1,
    'language.sourceExtension',
  )
  strings(language.reservedWords, 'language.reservedWords', true)
  strings(language.symbols, 'language.symbols', true)
  strings(language.escapeCodes, 'language.escapeCodes')
  strings(language.identifierSuffixes, 'language.identifierSuffixes')

  function contract(entry, path, additional) {
    check(text(entry?.signature), path + '.signature')
    if (additional || entry.receiver !== undefined)
      check(text(entry.receiver), path + '.receiver')
    strings(entry.constraints, path + '.constraints')
    strings(entry.fails, path + '.fails')
    for (const key of ['uses', 'forbids'])
      if (!additional || key in entry) strings(entry[key], path + '.' + key)
  }
  for (const [name, symbol] of index(catalog, source)) {
    check(
      ['type', 'function', 'effect', 'cost'].includes(symbol.kind),
      name + '.kind',
    )
    contract(symbol, name, false)
    const forms = symbol.additionalForms
    if (forms === undefined) continue
    check(Array.isArray(forms) && forms.length, name + '.additionalForms')
    for (const [i, form] of forms.entries()) {
      const path = name + '.additionalForms[' + i + ']'
      contract(form, path, true)
      check(!forms.slice(0, i).some((f) => isDeepStrictEqual(f, form)), path)
    }
  }
}

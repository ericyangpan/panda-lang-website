import { isDeepStrictEqual } from 'node:util'

export function changes(before, after) {
  const diff = []
  const old = new Map(before.symbols.map((symbol) => [symbol.name, symbol]))
  const current = new Map(after.symbols.map((symbol) => [symbol.name, symbol]))
  for (const name of [...new Set([...old.keys(), ...current.keys()])].sort()) {
    const a = old.get(name),
      b = current.get(name)
    if (!a) diff.push('+ ' + name + ' ' + b.signature)
    else if (!b) diff.push('- ' + name + ' ' + a.signature)
    else if (!isDeepStrictEqual(a, b)) {
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
        if (!isDeepStrictEqual(a[key], b[key]))
          diff.push(
            '~ ' +
              name +
              '.' +
              key +
              ' ' +
              JSON.stringify(a[key]) +
              ' -> ' +
              JSON.stringify(b[key]),
          )
      }
    }
  }
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (key === 'symbols') continue
    if (!isDeepStrictEqual(before[key], after[key])) {
      if (key === 'language') {
        const a = before.language || {},
          b = after.language || {}
        for (const field of new Set([...Object.keys(a), ...Object.keys(b)])) {
          if (!isDeepStrictEqual(a[field], b[field]))
            diff.push(
              '~ language.' +
                field +
                ' ' +
                JSON.stringify(a[field]) +
                ' -> ' +
                JSON.stringify(b[field]),
            )
        }
      } else
        diff.push(
          '~ ' +
            key +
            ' ' +
            JSON.stringify(before[key]) +
            ' -> ' +
            JSON.stringify(after[key]),
        )
    }
  }
  return diff
}

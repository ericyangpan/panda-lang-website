// Ratios are weighted by measured sites. Never turn an empty denominator into 0%.
export function percent({ hit, total }) {
  if (!total) return '—'
  if (hit === total) return '100%'
  if (hit / total >= .9995) return '>99.9%'
  return (hit / total * 100).toFixed(1) + '%'
}

export function inventory(symbols) {
  const modules = new Map()
  const totals = { fn: 0, method: 0, type: 0, effect: 0, cost: 0 }
  const entries = symbols.map(symbol => {
    const module = symbol.name.match(/^std\.[^.]+/)?.[0] || 'builtin'
    const kind = symbol.kind === 'function' ? (symbol.receiver ? 'method' : 'fn') : symbol.kind
    if (!modules.has(module)) modules.set(module, { fn: 0, method: 0, type: 0 })
    const counts = modules.get(module)
    if (kind in counts) counts[kind]++
    totals[kind]++
    return { ...symbol, module, kind }
  })
  const names = [...modules.keys()].filter(name => name !== 'builtin').sort()
  const global = modules.get('builtin')?.fn || 0
  return { modules, names, totals, global, entries }
}

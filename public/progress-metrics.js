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

// Unmeasured versions stay in their original position on the shared time axis.
export function trendSeries(rows, scope, group) {
  const measures = ['lines', scope === 'rust' ? 'functions' : 'branches'].map(key => {
    const counts = rows.map(r => r.coverage?.[scope]?.[key])
    return { key, counts, values: counts.map(c => c?.total ? 100 * c.hit / c.total : null) }
  })
  const keys = {
    all: ['modules', 'callables', 'moduleFns', 'methods', 'types'],
    std: ['modules', 'stdCalls', 'moduleFns', 'stdMethods', 'stdTypes'],
    builtin: ['globals', 'builtinMethods', 'builtinTypes', 'effects', 'costs'],
  }
  const api = rows.map(({ api: a }) => a && ({
    ...a, moduleFns: a.functions,
    callables: a.functions + (a.methods ?? 0) + a.globals,
    stdCalls: a.functions + (a.stdMethods ?? 0),
    builtinMethods: a.methods == null ? null : a.methods - a.stdMethods,
    builtinTypes: a.types - a.stdTypes,
  }))
  return [...measures, ...keys[group].map(key => ({ key, values: api.map(a => a?.[key] ?? null) }))]
}

export function trendDelta({ values, counts }, i) {
  if (values[i] == null || values[i - 1] == null) return null
  const diff = values[i] - values[i - 1]
  return counts ? Number(diff.toFixed(1)) : diff
}

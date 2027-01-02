// The compiler lists one public name with one or more calling forms.
export function apiDiff(archive, before, after) {
  const lookup = version => {
    const row = archive?.versions.find(v => v.version === version)
    if (!row) return null
    return new Map(row.ids.map(i => [archive.symbols[i].name, archive.symbols[i]]))
  }
  const a = lookup(before)
  const b = lookup(after)
  if (!a || !b) return null
  const compare = (entry, fields) => JSON.stringify([entry.kind, entry.forms.map(form =>
    fields.map(key => form[key] ?? null))])
  const result = []
  for (const name of new Set([...a.keys(), ...b.keys()])) {
    const old = a.get(name)
    const next = b.get(name)
    let change = old ? 'removed' : 'added'
    if (old && next) {
      const same = fields => compare(old, fields) === compare(next, fields)
      if (!same(['signature', 'receiver'])) change = 'signature'
      else if (!same(['uses', 'fails', 'forbids', 'constraints'])) change = 'contract'
      else continue
    }
    result.push({ name, old, next, change, module: name.match(/^std\.[^.]+/)?.[0] || 'builtin' })
  }
  return result.sort((a, b) => a.name.localeCompare(b.name))
}

export function commitRange(data, period, now = Date.now()) {
  if (!period) return data.commits.filter(row => row.current !== false)
  return data.commits.filter(row => (row.time * 1000 || Date.parse(row.date)) >= now - Number(period) * 86400000)
}

export function gap(counts) {
  return counts?.total ? counts.total - counts.hit : null
}

export function previousPoint(data) {
  return data.timeline?.findLast(row => row.version !== data.version)
}

export function maturity(contracts) {
  const rules = [
    ['programs', ['Entry', 'Source diagnostics', 'Names', 'Bindings', 'Signatures', 'Expression bodies', 'Control flow']],
    ['types', ['Instance members', 'Closed enums', 'Records', 'Refinements', 'Generic calls', 'Interface views', 'Interface aliases', 'Associated contracts']],
    ['storage', ['Mutation', 'Failure', 'Value storage', 'Exclusive storage', 'Cost guarantees']],
    ['library', ['Text', 'Collections', 'Numbers', 'Conversions', 'Standard library', 'File operations', 'JSON']],
    ['modules', ['Directory modules', 'Requirements', 'Contract groups', 'Authority', 'Projects', 'Portable packages']],
    ['tools', ['Verification', 'Tests', 'Agent interface', 'Generation']],
    ['targets', ['Native binding', 'Compiler checks', 'Bootstrap preparation']],
  ]
  const groups = new Map()
  for (const contract of contracts) {
    if (contract.group === 'Development coverage') continue
    const key = rules.find(([, names]) => names.includes(contract.name))?.[0] || 'other'
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(contract)
  }
  return [...groups.entries()]
}

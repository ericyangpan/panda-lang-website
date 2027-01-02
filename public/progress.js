import './toggle-theme.js'
import { inventory, percent, trendDelta, trendSeries } from './progress-metrics.js'
import { setupNavigation } from './navigation.js'
import { changesZh } from './progress-zh.js'

import { org, repo, t, unique, state, el, link, panel, unavailable, select } from './progress-ui.js'
import { commitRange } from './progress-analysis.js'
import { navigation, milestone, attention, matrix, apiPanel, quality, checks } from './progress-review.js'

function overview(d) {
  const headline = link(repo + 'actions/runs/' + d.run, state(d.status) + ' ↗')
  headline.className = 'result ' + d.status
  const summary = el('div', 'revision',
    el('strong', '', t('Development v', '开发版 v') + d.version), link(repo + 'commit/' + d.sha, d.sha.slice(0, 7)),
    'Linux', headline, el('time', '', new Date(d.updated).toLocaleString(document.documentElement.lang)))
  const last = d.status === 'pending' ? d.recent?.findLast(r => r.status === 'passed') : null
  if (last) summary.append(link(repo + 'actions/runs/' + last.run,
    t('Test counts below · last pass ', '下方测试数来自上次通过的 ') + last.sha.slice(0, 7)))
  const metrics = el('div', 'metrics')
  const names = {
    cargo: t('Cargo tests', 'Cargo 测试'), standard: t('Standard library examples', '标准库示例'),
    cookbook: t('Cookbook tasks', 'Cookbook 任务'), tooling: t('Editor tests', '编辑器工具测试'),
  }
  for (const [key, name] of Object.entries(names)) {
    const check = last?.checks[key] || d.checks[key]
    const value = check.passed == null ? '—' : String(check.passed)
    const total = key === 'cargo' && d.tests.length ? ' / ' + d.tests.length : ''
    metrics.append(el('div', '', name, el('div', 'metric',
      el('strong', '', value), total, el('small', check.state, state(check.state)))))
  }
  return el('div', 'summary', summary, metrics)
}

function meter(label, value) {
  const bar = el('progress', '')
  bar.max = value.total || 1
  bar.value = value.hit
  bar.setAttribute('aria-label', label)
  bar.hidden = !value.total
  const count = n => n.toLocaleString(document.documentElement.lang)
  return el('div', 'measure', el('span', '', label), el('strong', '', percent(value)), bar,
    el('small', '', count(value.hit) + ' / ' + count(value.total)))
}

function coverage(d) {
  const box = panel('coverage', t('Code coverage', '代码覆盖率'))
  for (const [id, title, folder] of [
    ['rust', t('Rust compiler', 'Rust 编译器'), ''],
    ['std', t('Panda standard library', 'Panda 标准库'), 'sdk/std/'],
    ['packages', t('SDK packages', 'SDK 包'), 'sdk/'],
  ]) {
    const group = d.coverage?.[id]
    if (!group) {
      box.append(el('div', 'missing', title, unavailable(d)))
      continue
    }
    const second = id === 'rust' ? 'functions' : 'branches'
    const label = id === 'rust' ? t('Functions', '函数') : t('Branches', '分支')
    const pair = row => [meter(t('Lines', '代码行'), row.lines), meter(label, row[second])]
    const entries = Object.entries(group.rows).sort(([, a], [, b]) =>
      (b.lines.total - b.lines.hit) - (a.lines.total - a.lines.hit))
    const unit = id === 'packages' ? t(' packages', ' 个包') : t(' files', ' 个文件')
    const list = el('div', 'scroll')
    const details = el('details', 'measured', el('summary', '', title,
      el('small', '', entries.length + unit), ...pair(group.totals)), list)
    details.ontoggle = () => {
      if (!details.open || list.childElementCount) return
      for (const [name, row] of entries) {
        const target = (id === 'packages' ? 'tree/' : 'blob/') + d.sha + '/' + folder + name
        list.append(el('div', 'source-row', link(repo + target, name + ' ↗'), ...pair(row)))
      }
    }
    box.append(details)
  }
  const std = d.coverage?.std
  if (std) box.append(el('p', 'note', t(
    'LLVM tracks src/ during Cargo tests. Wasm runs sdk/std with console fixtures and ' + std.cases + ' inputs per generator. SDK packages use their own tests.',
    'LLVM 统计 Cargo 测试对 src/ 的覆盖率。sdk/std 在 Wasm 上运行控制台用例和每组 ' + std.cases + ' 个生成输入。SDK 包独立运行各自的测试。')))
  return box
}

function library(d) {
  const box = panel('library', t('Standard library & built-ins', '标准库与内置项'))
  if (!d.catalog?.length) {
    box.append(unavailable(d))
    return box
  }
  const { modules, names, totals, global, entries } = inventory(d.catalog)
  const labels = {
    fn: t('Functions', '函数'), method: t('Methods', '方法'), type: t('Types', '类型'),
    effect: t('Effects', '效应'), cost: t('Costs', '成本'),
  }
  const metric = (n, name) => el('div', '', el('strong', '', String(n)), name)
  box.append(el('div', 'library-totals', metric(names.length, t('std.* modules', 'std.* 模块')),
    metric(totals.fn + totals.method, t('Callables', '可调用项')), metric(totals.type, labels.type)))
  const breakdown = [
    [t('Module functions', '模块函数'), totals.fn - global],
    [t('Methods', '方法'), totals.method],
    [t('Global functions', '全局函数'), global],
  ]
  for (const [label, count] of breakdown) {
    const bar = el('progress', '')
    bar.max = totals.fn + totals.method || 1
    bar.value = count
    bar.setAttribute('aria-label', label)
    box.append(el('div', 'split', label, bar, el('b', '', String(count))))
  }
  const builtin = t('Built-ins', '内置项')
  const nameOf = name => name === 'builtin' ? builtin : name
  const table = el('table', 'api-counts', el('thead', '', el('tr', '',
    ...[t('Module', '模块'), labels.fn, labels.method, labels.type].map(text => el('th', '', text)))))
  const body = el('tbody', '')
  const builtins = modules.get('builtin') || { fn: 0, method: 0, type: 0 }
  const subtotal = el('tr', 'std-total', el('th', '', t('std.* total', 'std.* 合计')),
    ...['fn', 'method', 'type'].map(k => el('td', '', String(totals[k] - builtins[k]))))
  const row = name => {
    const { fn, method, type } = modules.get(name)
    return el('tr', '', el('th', '', nameOf(name)), ...[fn, method, type].map(n => el('td', '', String(n))))
  }
  body.append(...names.map(row), subtotal)
  if (modules.has('builtin')) body.append(row('builtin'))
  table.append(body)
  box.append(el('details', '', el('summary', '', t('Counts by module', '按模块查看数量'), el('small', '',
    'std.* · ' + (totals.fn + totals.method - builtins.fn - builtins.method) + t(' callables', ' 个可调用项') +
    ' · ' + (totals.type - builtins.type) + t(' types', ' 个类型'))), table))
  const search = el('input', '')
  search.type = 'search'
  search.placeholder = t('Name or signature', '名称或签名')
  search.setAttribute('aria-label', search.placeholder)
  const group = select(t('All modules', '所有模块'), [...modules.keys()].map(n => [n, nameOf(n)]), render)
  const kind = select(t('All kinds', '所有类别'), Object.entries(labels), render)
  const list = el('div', 'scroll')
  const count = el('small', '')
  function render() {
    const q = search.value.trim().toLowerCase()
    const matches = entries.filter(r => (!kind.value || kind.value === r.kind) &&
      (!group.value || group.value === r.module) &&
      [r.name, r.receiver, ...r.signatures].join(' ').toLowerCase().includes(q))
    count.textContent = matches.length + ' / ' + entries.length
    list.replaceChildren()
    for (const r of matches) {
      const row = el('div', 'entry', r.name, el('small', '', labels[r.kind]))
      if (r.kind === 'fn' || r.kind === 'method') {
        for (const form of r.signatures) row.append(el('code', '', form))
        for (const key of ['uses', 'fails'])
          if (r[key].length) row.append(el('code', '', key + ' ' + r[key].join(', ')))
      }
      list.append(row)
    }
    if (!matches.length) list.append(t('No matches.', '没有匹配项。'))
  }
  search.oninput = render
  const directory = el('details', 'api-directory', el('summary', '', t('API directory', 'API 目录'), count),
    el('div', 'filters', group, kind, search), list)
  directory.ontoggle = () => { if (directory.open && !list.childElementCount) render() }
  box.append(directory, el('p', 'note', t(
    'Each qualified name counts once, including alternate signatures. The catalog also lists ' + totals.effect + ' effects and ' + totals.cost + ' cost markers.',
    '同一完整名称的多种签名只计一次。目录还收录了 ' + totals.effect + ' 个效应和 ' + totals.cost + ' 个成本标记。')))
  return box
}

function contracts(d) {
  const labels = {
    'Programs, expressions and values': '程序与表达式', 'Data and storage': '数据与存储',
    'Modules, interfaces and external operations': '模块、接口与权限',
    'Tools and distribution': '工具与分发', 'Development coverage': '0.x 扩展能力',
  }
  const score = items => {
    const count = items.filter(x => x.state === 'passed').length
    return (items.every(x => x.state === 'unknown') ? '—' : count) + ' / ' + items.length
  }
  const core = d.contracts.filter(r => r.group !== 'Development coverage')
  const box = panel('contracts', t('Conformance checks', '一致性测试'),
    el('p', 'core-count', t('1.0 target profile', '1.0 目标规范'), el('strong', '', score(core))))
  for (const group of unique(d.contracts, 'group')) {
    const items = d.contracts.filter(r => r.group === group)
    const grid = el('span', 'cells')
    const list = el('div', 'scroll')
    for (const row of items) {
      const cell = el('i', row.state)
      cell.title = row.name + ' · ' + state(row.state)
      grid.append(cell)
      list.append(el('div', 'entry',
        link(repo + 'blob/' + d.sha + '/docs/' + row.doc, row.name + ' ↗'),
        el('small', row.state, state(row.state)), el('code', '', row.filters.join(' · '))))
    }
    box.append(el('details', 'group', el('summary', '', t(group, labels[group] || group),
      grid, el('b', '', score(items))), list))
  }
  box.append(el('p', 'note', t(
    'One square per contract. All linked test filters must match passing tests. 0.x extensions are separate.',
    '每格一项契约，所有关联筛选词都匹配到通过的测试才计入。0.x 扩展单独统计。')))
  return box
}

function timeline(d) {
  const rows = d.timeline || []
  const box = panel('timeline', t('Version trends', '版本趋势'))
  if (!rows.length) {
    box.append(unavailable(d))
    return box
  }
  const labels = {
    lines: t('Line coverage', '行覆盖率'), functions: t('Function coverage', '函数覆盖率'),
    branches: t('Branch coverage', '分支覆盖率'), modules: t('std.* modules', '标准库模块'),
    callables: t('All callables', '可调用项'), types: t('All types', '类型'),
    moduleFns: t('Module functions', '模块函数'), methods: t('Methods', '方法'),
    stdCalls: t('std.* callables', '标准库可调用项'), stdMethods: t('std.* methods', '标准库方法'),
    stdTypes: t('std.* types', '标准库类型'), globals: t('Global functions', '全局函数'),
    builtinMethods: t('Built-in methods', '内置方法'), builtinTypes: t('Built-in types', '内置类型'),
    effects: t('Effects', '效应'), costs: t('Costs', '成本标记'),
  }
  function picker(label, choices, update) {
    return select(label, choices, update, false)
  }
  const scope = picker(t('Coverage', '覆盖率范围'), [
    ['rust', t('Rust compiler', 'Rust 编译器')], ['std', t('Panda standard library', 'Panda 标准库')],
    ['packages', t('SDK packages', 'SDK 包')],
  ], render)
  const group = picker(t('API scope', 'API 范围'), [
    ['all', t('Standard library & built-ins', '标准库与内置项')],
    ['std', t('Standard library only', '仅标准库')], ['builtin', t('Built-ins only', '仅内置项')],
  ], render)
  const version = picker(t('Inspect version', '查看版本'),
    rows.map((row, i) => [String(i), 'v' + row.version]), () => inspect(version.selectedIndex))
  const source = link('', '')
  const run = link('', t('Checks ↗', '验证记录 ↗'))
  const grid = el('div', 'time-grid')
  const table = el('div', 'time-table')
  const baseline = el('p', 'note', t('Only one version has this coverage measurement so far.',
    '这组覆盖率目前只有一个版本的实测值。'))
  const detail = el('details', '', el('summary', '', t('Data by version', '逐版本数据'), el('small', '', String(rows.length))), table)
  box.append(el('div', 'filters', scope, group, el('div', 'time-version', version, source, run)), baseline, grid, detail,
    el('p', 'note', t(
      'Each row has its own scale. Gaps indicate missing data. Linux tests use each version’s own suite. The catalog starts at 0.12.0 and includes methods from 0.17.0, increasing the callable count. Panda coverage starts at 0.25.3.',
      '各行独立缩放，空白处无数据。每个版本在 Linux 上运行当时的测试集。编译器自 0.12.0 提供目录，0.17.0 起将方法计入可调用项。Panda 源码覆盖率始于 0.25.3。')))
  let index = rows.length - 1
  let series
  const x = i => rows.length === 1 ? 500 : i * 1000 / (rows.length - 1)
  const value = (s, i) => s.values[i] == null ? '—' : s.counts ? percent(s.counts[i]) : String(s.values[i])
  function svg(tag, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
    for (const [key, v] of Object.entries(attrs)) node.setAttribute(key, v)
    return node
  }
  function spark(s) {
    const graph = svg('svg', { viewBox: '0 0 1000 44', preserveAspectRatio: 'none', 'aria-hidden': true })
    const points = s.values.filter(v => v != null)
    const top = Math.max(...points, 1)
    const bottom = s.counts && points.length ? Math.min(...points) : 0
    const y = v => top === bottom ? 22 : 38 - 32 * (v - bottom) / (top - bottom)
    let path = ''
    s.values.forEach((v, i) => {
      if (v == null) return
      path += (s.values[i - 1] == null ? 'M' : 'L') + x(i) + ' ' + y(v)
    })
    graph.append(svg('path', { d: path, class: 'time-line' }))
    const mark = svg('line', { y1: 0, y2: 44, class: 'time-mark' })
    graph.append(mark)
    const dots = s.values.map((v, i) => {
      if (v == null) return
      const dot = svg('line', { x1: x(i), x2: x(i), y1: y(v), y2: y(v), class: 'time-dot' })
      graph.append(dot)
      return dot
    })
    const score = el('b', '')
    const change = el('span', '')
    const raw = el('small', '')
    const plot = el('div', 'time-plot', graph)
    const pick = e => {
      const { left, width } = plot.getBoundingClientRect()
      const i = Math.round((e.clientX - left) / width * (rows.length - 1))
      if (i !== index && rows[i]) inspect(i)
    }
    plot.onpointermove = e => { if (e.pointerType === 'mouse') pick(e) }
    plot.onclick = pick
    grid.append(el('div', 'time-row', el('span', 'time-label', labels[s.key], raw), plot, score, change))
    return i => {
      mark.setAttribute('x1', x(i))
      mark.setAttribute('x2', x(i))
      for (const [j, dot] of dots.entries()) dot?.classList.toggle('chosen', i === j)
      score.textContent = value(s, i)
      const counts = s.counts?.[i]
      raw.textContent = counts?.total ? counts.hit.toLocaleString() + ' / ' + counts.total.toLocaleString() : ''
      const diff = trendDelta(s, i)
      change.className = 'time-diff' + (diff > 0 ? ' up' : diff < 0 ? ' down' : '')
      change.textContent = diff == null ? '—' : (diff > 0 ? '+' : '') + diff +
        (s.counts ? t(' pp', ' 个百分点') : '')
    }
  }
  function inspect(i) {
    index = i
    version.selectedIndex = i
    source.href = repo + 'commit/' + rows[i].sha
    source.textContent = rows[i].sha.slice(0, 7)
    run.href = repo + 'actions/runs/' + rows[i].run
    for (const s of series) s.update(i)
  }
  function render() {
    grid.replaceChildren()
    const axis = el('div', 'time-axis')
    const ticks = Math.min(5, rows.length)
    for (let i = 0; i < ticks; i++) {
      const j = Math.round(i * (rows.length - 1) / Math.max(1, ticks - 1))
      axis.append(el('span', '', rows[j].version))
    }
    grid.append(el('small', '', t('Metric', '指标')), axis, el('small', '', t('Value', '数值')),
      el('small', '', t('vs. previous', '较上版')))
    series = trendSeries(rows, scope.value, group.value)
    baseline.hidden = series[0].values.filter(v => v != null).length !== 1
    for (const s of series) s.update = spark(s)
    inspect(index)
    const head = el('tr', '', el('th', '', t('Version', '版本')),
      ...series.map(s => el('th', '', labels[s.key])))
    const body = el('tbody', '')
    rows.forEach((r, i) => body.prepend(el('tr', '', el('th', '', link(repo + 'commit/' + r.sha, r.version)),
      ...series.map(s => el('td', '', value(s, i))))))
    table.replaceChildren(el('table', 'api-counts', el('thead', '', head), body))
  }
  render()
  return box
}

function trend(rows) {
  const max = Math.max(...rows.map(r => r.core + r.extra))
  const chart = el('div', 'chart')
  const core = t('1.0 target', '目标规范')
  const extra = t('0.x extensions', '开发扩展')
  for (const row of rows) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 42 ' + max)
    svg.setAttribute('preserveAspectRatio', 'none')
    svg.setAttribute('aria-hidden', 'true')
    for (const [name, y] of [['core', max - row.core], ['extra', max - row.core - row.extra]]) {
      const rect = document.createElementNS(svg.namespaceURI, 'rect')
      rect.setAttribute('class', name)
      rect.setAttribute('width', '42')
      rect.setAttribute('y', y)
      rect.setAttribute('height', row[name])
      svg.append(rect)
    }
    const a = link(repo + 'blob/' + row.sha + '/docs/release-1.0.md#conformance-index', '')
    a.title = [row.version, core + ' ' + row.core, extra + ' ' + row.extra].join(' · ')
    a.setAttribute('aria-label', a.title)
    a.append(el('b', '', row.core + row.extra), svg, row.version)
    chart.append(a)
  }
  const last = rows.at(-1)
  const prev = rows.at(-2) || last
  const counts = key => prev[key] + ' → ' + last[key]
  return panel('history', t('Contracts by version', '各版本收录的契约数'), chart,
    el('div', 'legend', el('span', 'core', core + '  ' + counts('core')),
      el('span', 'extra', extra + '  ' + counts('extra'))),
    el('p', 'note', t('Index size at each minor version’s last commit. Comparison', '按各次版本最后一次提交统计索引条数。对比版本') +
      ' ' + prev.version + ' → ' + last.version))
}

function roadmap(d) {
  const box = panel('milestones', t('Release milestones', '发布路线'))
  const current = d.version.split('.').slice(0, 2).join('.')
  const labels = {
    'Version-aware documentation and clients': '文档与客户端版本匹配',
    'Compatibility review': '兼容性审查与独立项目迁移',
    'A stable, reproducible compiler and documented language subset': '稳定的语言子集与可复现的编译器',
    'The Panda compiler builds itself': '编译器自举',
  }
  const start = d.roadmap.findIndex(([tag]) => tag === current)
  for (const [tag, title] of d.roadmap.slice(start === -1 ? 0 : start)) {
    const name = tag === 'Future' ? t('Future', '未来') : tag
    box.append(el('div', 'stage' + (tag === current ? ' current' : ''),
      el('b', '', name), t(title, labels[title] || title)))
  }
  box.append(el('p', 'note', t(
    'The 1.0 release requires artifact comparison on Linux, Windows and macOS, a clean install and an independent seed rebuild.',
    '1.0 发布仍需比对 Linux、Windows 和 macOS 产物，验证干净安装并独立重建种子编译器。')),
    link(repo + 'blob/' + d.sha + '/docs/roadmap.md', t('Full roadmap ↗', '完整路线图 ↗')))
  return box
}

function changes(d) {
  const types = { feat: '功能', fix: '修复', test: '测试', docs: '文档', ci: '持续集成',
    chore: '维护', perf: '性能', build: '构建', refactor: '重构' }
  const period = select(t('Current version', '当前版本'), [
    ['7', t('Last 7 days', '近 7 天')], ['30', t('Last 30 days', '近 30 天')],
  ], render)
  const stats = el('div', 'activity-stats')
  const items = el('div', 'scroll changes')
  const count = el('small', '')
  const scopes = unique(d.commits, 'scope').filter(Boolean).sort()
  const scope = select(t('All modules', '所有模块'), scopes.map(x => [x, x]), render)
  const kind = select(t('All types', '所有类型'),
    [...unique(d.commits, 'kind').map(x => [x, t(x, types[x] || x)]), ['breaking', t('Breaking', '不兼容')]], render)
  function render() {
    const all = commitRange(d, period.value).filter(c => !scope.value || c.scope === scope.value)
    const is = (row, key) => key === 'breaking' ? row.breaking : row.kind === key
    const rows = all.filter(c => !kind.value || is(c, kind.value))
    stats.replaceChildren(...[['feat', t('Features', '功能')], ['fix', t('Fixes', '修复')],
      ['perf', t('Performance', '性能')], ['breaking', t('Breaking', '不兼容')]].map(([key, label]) => {
      const button = el('button', '', el('b', '', String(all.filter(c => is(c, key)).length)), label)
      button.disabled = !all.some(c => is(c, key)) && kind.value !== key
      button.setAttribute('aria-pressed', String(kind.value === key))
      button.onclick = () => { kind.value = kind.value === key ? '' : key; render() }
      return button
    }))
    items.scrollTop = 0
    count.textContent = rows.length + t(' commits', ' 次主线提交')
    items.replaceChildren()
    for (const c of rows) {
      const title = t(c.title, changesZh[c.sha] || c.title)
      const a = link(repo + 'commit/' + c.sha, title)
      a.title = c.title
      items.append(el('div', 'change', el('small', 'label ' + c.kind, t(c.kind, types[c.kind] || c.kind)),
        el('div', '', a, el('code', '', [c.breaking ? t('Breaking', '不兼容') : '', c.scope, c.sha.slice(0, 7), c.date].filter(Boolean).join(' · ')))))
    }
    if (!rows.length) items.append(t('No matching changes.', '没有匹配的变更。'))
  }
  render()
  return panel('commits', t('Recent changes', '近期交付'), el('div', 'filters', period, scope, kind),
    stats, count, items)
}

function ecosystem(d) {
  const labels = {
    'Matching releases': ['配套版本同步', '核对安装包、编译器、SDK、文档与编辑器版本，发布后复查索引。'],
    'Cookbook and discovery': ['Cookbook 与检索', '首批 100 个双语任务，检查运行结果、搜索和目录收录。'],
    'Agent-facing CLI': ['面向智能体的 CLI', '支持离线发现、诊断和变更审查，衡量首次成功率与修复轮数。'],
    'Editor support': ['编辑器支持', '核对高亮、补全、诊断和导航，版本不匹配时保留高亮。'],
    'Installation and updates': ['安装与更新', '按平台验证安装、升级与回滚，在仓库外创建项目。'],
    'Browser examples': ['浏览器示例', '运行短程序，查看输出或诊断，复制代码并分享链接。'],
    'Optional agent skill': ['智能体技能', '固定模型与任务，比较 CLI、文档和技能的效果。'],
    MCP: ['MCP', '出现需要实时编辑器状态或持久语义会话的工作流后再评估。'],
  }
  const list = el('div', '')
  const priority = select(t('All priorities', '所有优先级'),
    [...new Set(d.priorities.map(([p]) => p))].map(p => [p, p === 'Deferred' ? t(p, '暂缓') : p]), render)
  function render() {
    list.replaceChildren()
    for (const [p, title, goal] of d.priorities) {
      if (priority.value && p !== priority.value) continue
      const [zh, summary] = labels[title] || [title, goal]
      list.append(el('details', '', el('summary', '',
        el('small', 'label ' + p, p === 'Deferred' ? t(p, '暂缓') : p), t(title, zh)),
        el('p', '', t(goal, summary))))
    }
  }
  render()
  return panel('ecosystem', t('Ecosystem priorities', '生态路线图'), priority, list,
    link(repo + 'blob/' + d.sha + '/docs/ecosystem-roadmap.md', t('Acceptance criteria ↗', '验收条件原文 ↗')))
}

function pins(d) {
  const box = panel('pins', t('Pinned companions', '配套仓库版本'))
  for (const [key, title] of [['website', t('Website and docs', '网站与文档')], ['tooling', t('Editor tooling', '编辑器工具')]]) {
    const ref = d.pins[key]
    const base = org + key
    box.append(el('div', 'pin', el('strong', '', title), link(base + '/tree/' + ref, ref.slice(0, 7)),
      link(base + '/compare/' + ref + '...main', t('Compare with main ↗', '与 main 对比 ↗'))))
  }
  box.append(el('p', 'note', t('Checks use the revisions pinned by the compiler. Cookbook tasks can reuse standard library examples.',
    '测试使用编译器锁定的配套版本。Cookbook 可复用标准库示例，两组结果不能相加。')),
    link(repo + 'blob/' + d.sha + '/.github/ecosystem.json', t('Revision manifest ↗', '版本清单 ↗')))
  return box
}

function suites(d) {
  const search = el('input', '')
  search.type = 'search'
  search.placeholder = t('Search files or tests', '搜索文件或用例')
  search.setAttribute('aria-label', search.placeholder)
  const list = el('div', 'suites')
  function render() {
    const q = search.value.trim().toLowerCase()
    const matches = d.tests.filter(r => (r.suite + ' ' + r.name).toLowerCase().includes(q))
    list.replaceChildren()
    for (const suite of unique(matches, 'suite')) {
      const rows = matches.filter(x => x.suite === suite)
      const passed = rows.filter(x => x.result === 'ok').length
      const details = el('details', '', el('summary', '', el('code', '', suite),
        el('small', passed === rows.length ? 'passed' : 'failed', passed + ' / ' + rows.length)))
      details.ontoggle = () => {
        if (!details.open || details.children.length > 1) return
        details.append(el('div', 'scroll', ...rows.map(r =>
          el('div', 'case', el('code', '', r.name), el('small', r.result, state(r.result))))))
      }
      list.append(details)
    }
    if (!matches.length) list.append(d.tests.length ? t('No matching tests.', '没有匹配的测试。') : state(d.checks.cargo.state))
  }
  search.oninput = render
  render()
  return panel('tests', t('Cargo test results', 'Cargo 测试明细'), search, list)
}

let current
let loading = false
let error = false
const root = () => document.querySelector('#dashboard')
function display(data) {
  const release = root().dataset
  root().replaceChildren(overview(data), navigation(), el('div', 'panels',
    attention(data, release), milestone(data, release), changes(data), matrix(data, release),
    quality(data), checks(data), coverage(data), library(data), apiPanel(data),
    timeline(data), contracts(data), trend(data.history), roadmap(data), ecosystem(data), pins(data)), suites(data))
  if (!current && location.hash && !window.scrollY)
    document.getElementById(location.hash.slice(1))?.scrollIntoView()
}
function message() {
  const node = document.querySelector('.progress-message')
  node.hidden = !!current && !error
  if (error) node.textContent = current
    ? t('Refresh failed. Last report ', '更新失败，当前结果来自 ') + new Date(current.updated).toLocaleString()
    : t('Results unavailable. Retrying in one minute.', '暂时无法读取结果，一分钟后重试。')
}

async function refresh() {
  if (loading || document.hidden) return
  loading = true
  try {
    const response = await fetch('/api/progress', { signal: AbortSignal.timeout(15000) })
    if (!response.ok) throw Error()
    const data = await response.json()
    if (data.format !== 1) throw Error()
    if (!current || Date.parse(data.updated) > Date.parse(current.updated)) {
      display(data)
      current = data
    }
    error = false
  } catch {
    error = true
  } finally {
    message()
    loading = false
  }
}

setupNavigation({
  anchors: 'main, section[id]',
  swap(next) {
    for (const selector of ['header .brand', 'main'])
      document.querySelector(selector).replaceWith(next.querySelector(selector))
  },
  after() {
    if (current) display(current)
    message()
  },
})
refresh()
setInterval(refresh, 60000)
document.addEventListener('visibilitychange', refresh)

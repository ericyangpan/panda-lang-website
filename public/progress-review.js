import { el, link, panel, repo, select, state, t, unavailable, unique } from './progress-ui.js'
import { apiDiff, gap, maturity, previousPoint } from './progress-analysis.js'
import { percent } from './progress-metrics.js'

const blob = (d, path) => repo + 'blob/' + d.sha + '/' + path
const core = d => d.contracts.filter(r => r.group !== 'Development coverage')
const passed = rows => rows.filter(r => r.state === 'passed').length
const number = n => n == null ? '—' : n.toLocaleString(document.documentElement.lang)
const signed = n => n == null ? '—' : (n > 0 ? '+' : '') + number(n)
const stat = (name, value, extra = '') => el('div', '', el('small', '', name), el('strong', '', value), extra)
const count = (n, total) => number(n) + ' / ' + total
const sourceNames = () => ({
  rust: t('Rust compiler', 'Rust 编译器'), std: t('Panda standard library', 'Panda 标准库'),
  packages: t('SDK packages', 'SDK 包'),
})

export function navigation() {
  const nav = el('nav', 'review-nav')
  nav.setAttribute('aria-label', t('Dashboard sections', '看板分区'))
  for (const [id, name] of [
    ['milestone', t('Overview', '概览')], ['readiness', t('1.0 readiness', '1.0 验收')],
    ['quality', t('Quality', '工程质量')], ['library', t('Library', '标准库')],
    ['api-diff', t('API diff', 'API 对比')], ['timeline', t('Trends', '版本趋势')],
    ['contracts', t('Contracts', '一致性')], ['milestones', t('Roadmap', '路线图')],
    ['tests', t('Tests', '测试明细')],
  ]) nav.append(link('#' + id, name))
  return nav
}

export function milestone(d, release) {
  const rows = core(d)
  const minor = d.version.split('.').slice(0, 2).join('.')
  const current = d.roadmap.findIndex(([v]) => v === minor)
  const next = current < 0 ? null : d.roadmap[current + 1]
  const [version, title, criteria] = next || ['—', t('See roadmap', '查看路线图'), '']
  const review = version === '1.0 RC'
  const known = rows.some(r => r.state !== 'unknown')
  const cells = el('div', 'milestone-strip')
  for (const row of rows) {
    const cell = el('i', row.state)
    cell.title = row.name + ' · ' + state(row.state)
    cells.append(cell)
  }
  return panel('milestone', t('Next milestone', '下一里程碑'),
    el('div', 'rc', el('b', '', version), review ? t(title, '兼容性评审') : title),
    el('p', 'milestone-text', review ? t(
      'Verify independent projects, test migrations and review the list of stable contracts.',
      '验证独立项目能否升级，补齐迁移用例，审定首批稳定契约。') : criteria),
    el('div', 'readiness-score', link('#readiness', t('Core contracts · Linux ↓', '核心契约 · Linux ↓')),
      el('b', '', count(known ? passed(rows) : null, rows.length))), cells,
    el('div', 'receipt',
      stat(t('macOS installer', 'macOS 安装版'), 'v' + release.installer),
      stat(t('Cross-platform release', '三平台验收版'), link('/ecosystem.json', 'v' + release.release + ' ↗'))),
    el('p', 'note', t('The full release also requires a clean installation and an independent seed rebuild.',
      '正式发布还需验证干净安装和种子编译器的独立重建。')))
}

export function attention(d, release) {
  const items = el('div', 'concerns')
  const add = (target, text) => {
    const a = link(target, text + (target.startsWith('#') ? ' ↓' : ' ↗'))
    if (target === '#commits') a.onclick = () => {
      const [period, scope, kind] = document.querySelectorAll('#commits select')
      period.value = scope.value = ''
      kind.value = 'breaking'
      kind.dispatchEvent(new Event('change'))
    }
    items.append(a)
  }
  if (d.status !== 'passed') add(repo + 'actions/runs/' + d.run, state(d.status))
  const prior = previousPoint(d)
  const old = gap(prior?.coverage?.rust?.lines)
  const current = gap(d.coverage?.rust?.totals.lines)
  if (old != null && current > old)
    add('#quality', t('Uncovered Rust lines', 'Rust 未覆盖行') + ' ' + signed(current - old) + ' · vs v' + prior.version)
  const breaking = d.commits.filter(c => c.current && c.breaking).length
  if (breaking) add('#commits', breaking + t(' commits marked breaking', ' 次提交标注不兼容'))
  const delta = d.status === 'passed' && apiDiff(d.apiArchive, prior?.version, d.version)
  if (delta) {
    const edits = delta.filter(r => r.change !== 'added').length
    if (edits) add('#api-diff', edits + t(' API changes to review', ' 项 API 变更待核对'))
  }
  if (Number(release.tasks)) add('/' + t('', 'zh-Hans/') + 'cookbook/',
    release.tasks + t(' Cookbook tasks need a source build', ' 项 Cookbook 任务需源码构建'))
  if (!items.childElementCount) items.append(t('No new alerts in the measured checks.', '本次测量未发现新增提醒。'))
  return panel('attention', t('Needs attention', '需要关注'), items)
}

export function matrix(d, release) {
  const areas = {
    programs: t('Syntax & calls', '语法与调用'), types: t('Types & interfaces', '类型与接口'),
    storage: t('Ownership & errors', '所有权与错误'), library: t('Data & libraries', '数据与标准库'),
    modules: t('Modules & permissions', '模块与权限'), tools: t('Tools & verification', '工具与验证'),
    targets: t('Backends & bootstrap', '后端与自举准备'), other: t('Other', '其他'),
  }
  const box = panel('readiness', t('1.0 readiness matrix', '1.0 成熟度矩阵'))
  const grid = el('div', 'readiness-grid')
  const headers = [t('Area', '能力领域'), t('Spec links', '规范文档'), t('Test links', '测试映射'),
    t('Linux passed', 'Linux 通过'), t('Three platforms', '三平台验收')]
  grid.append(el('div', 'matrix-head', ...headers.map(name => el('span', '', name))))
  for (const [key, rows] of maturity(d.contracts)) {
    const score = (n, label) => {
      const mark = el('span', n == null ? 'unknown' : n === rows.length ? 'passed' : 'incomplete',
        count(n, rows.length))
      mark.setAttribute('aria-label', label + ' ' + mark.textContent)
      return mark
    }
    const field = (key, valid) => rows.some(r => key in r) ? rows.filter(valid).length : null
    const tests = rows.some(r => r.state !== 'unknown') ? passed(rows) : null
    const evidence = el('div', 'matrix-evidence')
    for (const r of rows) {
      const row = el('div', 'rule-row',
        link(blob(d, 'docs/' + r.doc), r.name + ' ↗'), el('small', r.state, state(r.state)),
        el('code', '', r.filters.join(' · ')))
      for (const file of r.sources || []) row.append(link(blob(d, file), file + ' ↗'))
      evidence.append(row)
    }
    grid.append(el('details', '', el('summary', '',
      el('b', '', areas[key]), score(field('documented', r => r.documented), headers[1]),
      score(field('sources', r => r.sources?.length), headers[2]), score(tests, headers[3]),
      el('span', '', release.compiler === d.sha ? t('Receipt', '有记录') : t('Pending', '待验收'))), evidence))
  }
  box.append(grid, el('p', 'note', t(
    'Expand an area for its rules, source files and test filters. Counts track linked documents, mapped tests and passing contracts. Cross-platform evidence must match this commit.',
    '展开查看规范、测试源码和筛选词。前三列分别统计文档文件存在、有对应测试和通过测试的契约数。三平台记录需与当前提交一致。')))
  const gates = el('div', 'release-gates')
  if (release.compiler !== d.sha) {
    box.append(el('p', 'note', t(
      'No matching three-platform receipt for this commit. The latest published receipt covers ',
      '当前提交尚无匹配的三平台验收记录。最近发布的记录对应 '),
      link('/ecosystem.json', 'v' + release.release + ' ↗')))
  }
  for (const [title, path, status] of [
    [t('Stable subset', '稳定范围'), 'docs/release-1.0.md#compatibility', t('1.x policy', '1.x 兼容策略')],
    [t('Migration', '迁移验证'), 'docs/roadmap.md#10--stable-supported-subset', t('RC review', 'RC 评审')],
    [t('Clean install', '干净安装'), 'tools/test-distribution.py', t('Test suite', '测试套件')],
    [t('Independent rebuild', '独立重建'), 'docs/release-1.0.md#rebuild-the-seed', t('Seed checks', '种子验证')],
  ]) gates.append(link(blob(d, path), title + ' · ' + status + ' ↗'))
  box.append(gates)
  return box
}

export function apiPanel(d) {
  const box = panel('api-diff', t('API diff', 'API 对比'))
  const archive = d.apiArchive
  const versions = archive?.versions || []
  if (versions.length < 2) {
    box.append(unavailable(d))
    return box
  }
  const options = versions.map(r => [r.version, 'v' + r.version]).reverse()
  const before = select(t('Base version', '基准版本'), options, reset, false)
  const after = select(t('Target version', '目标版本'), options, reset, false)
  before.selectedIndex = 1
  const swap = el('button', 'swap', '⇄')
  swap.setAttribute('aria-label', t('Swap versions', '交换版本'))
  swap.onclick = () => {
    const old = before.value
    before.value = after.value
    after.value = old
    reset()
  }
  const labels = {
    added: t('Added', '新增'), removed: t('Removed', '移除'),
    signature: t('Signature', '签名变化'), contract: t('Contract only', '仅契约变化'),
  }
  const stats = el('div', 'activity-stats')
  const module = select(t('All modules', '所有模块'), [], render)
  const search = el('input', '')
  search.type = 'search'
  search.placeholder = t('Search names or signatures', '搜索名称或签名')
  search.setAttribute('aria-label', search.placeholder)
  search.oninput = render
  const entries = el('div', 'diff-entries scroll')
  const total = el('small', '')
  const comparison = link('', '')
  const source = version => versions.find(r => r.version === version).sha
  let rows, filter
  function reset() {
    const from = source(before.value)
    const to = source(after.value)
    comparison.href = repo + 'compare/' + from + '..' + to
    comparison.textContent = from.slice(0, 7) + ' → ' + to.slice(0, 7) + ' ↗'
    rows = apiDiff(archive, before.value, after.value)
    filter = ''
    search.value = ''
    module.length = 1
    for (const name of unique(rows, 'module').sort())
      module.add(new Option(name === 'builtin' ? t('Built-ins', '内置项') : name, name))
    render()
  }
  function declaration(item, version, cls) {
    const block = el('div', 'declaration ' + cls, el('small', '', 'v' + version + ' · ' + t(item.kind, {
      function: '函数', effect: '效应', type: '类型', cost: '成本',
    }[item.kind] || item.kind)))
    for (const form of item.forms) {
      const parts = [form.signature]
      if (form.receiver) parts.unshift(form.receiver + ' →')
      for (const field of ['uses', 'fails', 'forbids', 'constraints'])
        if (form[field]?.length) parts.push(field + ' ' + form[field].join(', '))
      block.append(el('code', '', parts.join('  ')))
    }
    return block
  }
  function render() {
    stats.replaceChildren(...Object.entries(labels).map(([key, name]) => {
      const n = rows.filter(r => r.change === key).length
      const btn = el('button', '', el('b', '', String(n)), name)
      btn.setAttribute('aria-pressed', String(filter === key))
      btn.onclick = () => { filter = filter === key ? '' : key; render() }
      return btn
    }))
    const q = search.value.toLowerCase().trim()
    const matches = rows.filter(r => (!filter || filter === r.change) &&
      (!module.value || r.module === module.value) && (!q || [r.name, ...[r.old, r.next].flatMap(
        item => item?.forms.flatMap(f => [f.receiver, f.signature]) || [])].join(' ').toLowerCase().includes(q)))
    total.textContent = count(matches.length, rows.length)
    entries.replaceChildren()
    entries.scrollTop = 0
    for (const r of matches) {
      const row = el('div', 'diff-row', el('b', '', r.name), el('small', 'label ' + r.change, labels[r.change]))
      if (r.old) row.append(declaration(r.old, before.value, 'old'))
      if (r.next) row.append(declaration(r.next, after.value, 'new'))
      entries.append(row)
    }
    if (!matches.length) entries.append(rows.length ? t('No matches.', '没有匹配项。') : t('No API differences.', '两个目录一致。'))
  }
  reset()
  box.append(el('div', 'filters', before, swap, after, comparison), stats, el('div', 'filters', module, search, total),
    entries, el('p', 'note', t(
      'Verified compiler catalogs since 0.12.0. Methods appear from 0.17.0. Changed signatures include receiver and overload changes. Review compatibility against the source.',
      '对比 0.12.0 起各版已验证的编译器目录，方法自 0.17.0 收录。签名变化包含接收者和重载变化，兼容性需结合源码判断。')))
  return box
}

export function quality(d) {
  const box = panel('quality', t('Coverage gaps', '测试缺口'))
  const scope = select(t('Source', '代码范围'), Object.entries(sourceNames()), render, false)
  const range = select(t('Baseline', '比较基准'), [
    ['version', t('Since previous version', '相对上一版')], ['push', t('This push', '本次推送')],
  ], render, false)
  const body = el('div', 'gap-report')
  function render() {
    const key = scope.value
    const metric = d.coverage?.[key]
    const patch = metric?.changes?.[range.value]
    const last = range.value === 'version' ? previousPoint(d)
      : d.recent?.findLast(row => row.sha === patch?.sha && row.status === 'passed')
    const missing = gap(metric?.totals.lines)
    const baseline = gap(last?.coverage[key]?.lines)
    body.replaceChildren()
    if (missing == null) {
      body.append(unavailable(d))
      const last = d.timeline?.at(-1)
      const n = gap(last?.coverage?.[key]?.lines)
      if (n != null) body.append(el('p', 'note', t('Last verified gap', '上次实测未覆盖行') + ' · ' + number(n) + ' · ',
        link(repo + 'commit/' + last.sha, last.sha.slice(0, 7) + ' ↗')))
      return
    }
    const delta = baseline == null ? null : missing - baseline
    const change = el('small', delta > 0 ? 'failed' : delta < 0 ? 'passed' : '',
      baseline == null ? t('No baseline', '暂无基准') : signed(delta) + ' · ' + (range.value === 'version' ? 'v' + last.version : last.sha.slice(0, 7)))
    body.append(el('div', 'receipt',
      stat(t('Uncovered lines', '未覆盖行'), number(missing), change),
      stat(t('Changed line coverage', '变更行覆盖率'), patch?.total ? percent(patch) : '—',
        el('small', '', patch?.total ? count(patch.hit, number(patch.total)) :
          patch ? t('No measured changes', '无可测变更行') : t('Unavailable', '暂无数据')))))
    const history = (d.timeline || []).filter(point => gap(point.coverage?.[key]?.lines) != null)
    if (history.length > 1) {
      const chart = el('div', 'debt-chart')
      const maximum = Math.max(1, ...history.map(p => gap(p.coverage[key].lines)))
      for (const p of history) {
        const n = gap(p.coverage[key].lines)
        const bar = el('progress', '')
        bar.max = maximum
        bar.value = n
        const text = 'v' + p.version + ' · ' + number(n)
        bar.setAttribute('aria-label', text)
        const a = link(repo + 'commit/' + p.sha, '')
        a.title = text
        a.append(bar)
        chart.append(a)
      }
      body.append(el('details', 'debt-history', el('summary', '', t('Uncovered lines by version', '各版未覆盖行数')),
        chart, el('div', 'scroll', ...history.reverse().map(p =>
          el('div', 'case', link(repo + 'commit/' + p.sha, 'v' + p.version + ' ↗'),
            el('b', '', number(gap(p.coverage[key].lines))))))))
    }
    if (patch?.total) {
      const list = el('div', 'scroll')
      for (const row of patch.rows) {
        const path = row.path + (row.firstMiss ? '#L' + row.firstMiss : '')
        const bar = el('progress', '')
        bar.max = row.total
        bar.value = row.hit
        bar.setAttribute('aria-label', row.path)
        list.append(el('div', 'gap-row', link(blob(d, path), row.path), bar, el('small', '', count(row.hit, row.total))))
      }
      body.append(link(repo + 'compare/' + patch.sha + '...' + d.sha,
        t('Compare source', '查看源码差异') + ' · ' + patch.sha.slice(0, 7) + ' ↗'), list)
    }
    body.append(el('p', 'note', t(
      'Counts added or edited executable lines. Up to 15 files are ranked by uncovered changes. Each link jumps to the first missed line when available.',
      '统计新增或修改的可执行行。按未覆盖的变更行数列出前 15 个文件，链接定位到首个未命中的变更行。')))
  }
  render()
  box.append(el('div', 'filters', scope, range), body)
  return box
}

export function checks(d) {
  const box = panel('checks', t('Regressions & stability', '回归与稳定性'))
  const runs = d.recent || []
  if (runs.length) {
    const successes = runs.filter(r => r.status === 'passed').length
    let streak = 0
    const strip = el('div', 'run-strip')
    const failures = el('div', 'scroll')
    for (const row of runs) {
      const url = repo + 'actions/runs/' + row.run
      const a = link(url, row.status === 'passed' ? '✓' : '!')
      a.title = row.updated.slice(0, 10) + ' · ' + row.sha.slice(0, 7) + ' · ' + state(row.status)
      a.setAttribute('aria-label', a.title)
      a.className = row.status
      strip.append(a)
      if (row.status === 'passed') streak++
      else {
        streak = 0
        failures.prepend(el('div', 'entry', link(url, a.title + ' ↗'),
          ...row.examples.map(name => el('code', '', name))))
      }
    }
    box.append(el('div', 'receipt',
      stat(t('Completed runs passed', '已完成检查通过'), count(successes, runs.length)),
      stat(t('Passing streak', '连续通过'), String(streak))), strip)
    if (failures.childElementCount) box.append(el('details', '',
      el('summary', '', t('Incomplete runs', '未通过记录')), failures))
    box.append(el('p', 'note', t('Last 30 completed dashboard runs at most, oldest first. Cancelled runs are excluded.',
      '最多显示最近 30 次已完成的看板检查，按时间从早到晚排列，不含取消的运行。')))
  }
  const mutations = d.coverage?.std?.mutations
  if (mutations?.length) {
    const detected = mutations.filter(m => m.status === 'killed').length
    const list = el('div', 'scroll')
    for (const m of mutations) {
      const labels = { killed: t('Detected', '已检出'), survived: t('Missed', '未检出'), invalid: t('Invalid', '无效') }
      list.append(el('div', 'case', link(blob(d, 'sdk/std/' + m.file + (m.line ? '#L' + m.line : '')),
        m.file + ' · ' + m.id), el('small', m.status === 'killed' ? 'passed' : 'failed', labels[m.status])))
    }
    box.append(el('details', 'mutation', el('summary', '', t('Standard library mutations detected', '标准库变异检出'),
      el('b', '', count(detected, mutations.length))), list),
    el('p', 'note', t('Targeted mutations check whether the test suite catches deliberate changes in library behavior.',
      '在标准库中逐一引入预设错误，检查测试能否发现行为变化。')))
  } else box.append(unavailable(d))
  return box
}

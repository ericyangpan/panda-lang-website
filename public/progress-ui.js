const org = 'https://github.com/panda-prime/'
const repo = org + 'panda/'
const t = (en, zh) => document.documentElement.lang === 'en' ? en : zh
const unique = (rows, key) => [...new Set(rows.map(row => row[key]))]
const state = value => ({
  pending: t('Checking', '验证中'), unknown: t('Unverified', '未验证'),
  incomplete: t('Checks incomplete', '验证未全部通过'), failed: t('Failed', '失败'),
  passed: t('Passed', '通过'), ok: t('Passed', '通过'), FAILED: t('Failed', '失败'),
  ignored: t('Skipped', '跳过'),
})[value]

function el(tag, cls, ...children) {
  const element = document.createElement(tag)
  if (cls) element.className = cls
  element.append(...children)
  return element
}

function link(href, text) {
  const a = el('a', '', text)
  a.href = href
  return a
}

function panel(id, title, ...children) {
  const section = el('section', 'panel', el('h2', '', title), ...children)
  section.id = id
  return section
}

function unavailable(d) {
  return el('small', '', d.status === 'pending' ? t('Measuring…', '统计中…') : t('No data for this revision', '此提交暂无数据'))
}

function select(label, choices, update, includeAll = true) {
  const control = el('select', '')
  control.setAttribute('aria-label', label)
  if (includeAll) control.add(new Option(label, ''))
  for (const [value, text] of choices) control.add(new Option(text, value))
  control.onchange = update
  return control
}

export { org, repo, t, unique, state, el, link, panel, unavailable, select }

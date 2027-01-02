const $ = selector => document.querySelector(selector)

export function setupSearch() {
  const { root } = document.body.dataset
  const zh = document.documentElement.lang === 'zh-Hans'

  const dialog = $('dialog')
  const input = $('dialog input')
  const status = $('dialog [role=status]')
  const results = $('.results')
  let records
  function search() {
    const phrase = input.value.toLowerCase().trim()
    const words = phrase.split(/\s+/)
    const matches = []
    for (const item of records) {
      const title = item.title.toLowerCase()
      const body = item.text.toLowerCase()
      const all = title + ' ' + body
      if (!phrase && item.href.includes('#')) continue
      if (!words.every((word) => all.includes(word))) continue
      const score =
        title === phrase
          ? 4
          : title.startsWith(phrase)
            ? 3
            : title.includes(phrase)
              ? 2
              : body.includes(phrase)
                ? 1
                : 0
      matches.push({ item, score })
    }
    matches.sort((a, b) => b.score - a.score)
    status.textContent = phrase
      ? zh
        ? '找到 ' + matches.length + ' 条结果'
        : matches.length + ' results'
      : zh
        ? '所有页面'
        : 'All pages'
    results.replaceChildren()
    for (const { item } of matches) {
      const link = document.createElement('a')
      link.href = item.href
      link.textContent =
        item.page === item.title ? item.page : item.page + ' › ' + item.title
      const excerpt = document.createElement('small')
      const pos = item.text.toLowerCase().indexOf(words[0])
      const start = Math.max(0, pos - 35)
      excerpt.textContent =
        (start ? '…' : '') +
        item.text.slice(start, start + 130) +
        (item.text.length > start + 130 ? '…' : '')
      link.append(excerpt)
      results.append(link)
    }
    results.scrollTop = 0
  }
  async function openSearch() {
    if (dialog.open) return
    dialog.showModal()
    input.select()
    if (!records) {
      status.textContent = zh ? '加载中…' : 'Loading…'
      try {
        const response = await fetch(root + 'search.json')
        if (!response.ok) throw Error(response.status)
        records = await response.json()
      } catch {
        status.textContent = zh
          ? '无法加载索引，请关闭后重试。'
          : 'Unable to load the index. Close and retry.'
        return
      }
    }
    search()
  }
  $('.find-docs').disabled = false
  $('.find-docs').onclick = openSearch
  input.oninput = () => {
    if (records) search()
  }
  dialog.querySelector('form').onsubmit = (e) => {
    if (e.submitter?.matches('button')) return
    e.preventDefault()
    results.firstElementChild?.click()
  }
  results.onclick = (e) => {
    if (e.target.closest('a')) dialog.close()
  }
  dialog.addEventListener('keydown', (e) => {
    if (e.isComposing) return
    if (e.key === 'Enter' && e.target === input) {
      e.preventDefault()
      results.firstElementChild?.click()
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const down = e.key === 'ArrowDown'
      const target = e.target.closest('a')
      const next = target
        ? down
          ? target.nextElementSibling
          : target.previousElementSibling
        : down
          ? results.firstElementChild
          : results.lastElementChild
      ;(next || input).focus()
    }
  })
  if (!/Mac|iPhone|iPad/.test(navigator.platform))
    $('.find-docs kbd').textContent = 'Ctrl K'
}
addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    const button = $('.find-docs')
    if (!button || button.disabled) return
    e.preventDefault()
    button.click()
  }
})

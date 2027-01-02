import { setupNavigation } from './navigation.js'
import './toggle-theme.js'
import { execute } from './runtime.js'

const site = new URL('./', import.meta.url)
const $ = (s) => document.querySelector(s)
const directory = $('.directory')
const small = matchMedia('(max-width: 53rem)')
function fit() {
  directory.open = !small.matches
  if (directory.open) {
    const active = $('.tree [aria-current]')
    directory.scrollTop = active.offsetTop - directory.clientHeight / 2
  }
}
fit()
small.addEventListener('change', fit)

let anchors, sections
function updatePage() {
  const { failed, copied } = document.body.dataset
  anchors = [...document.querySelectorAll('.outline a')]
  sections = anchors.map((a) => document.getElementById(a.hash.slice(1)))
  $('.mobile-toc').onclick = (e) => {
    if (e.target.closest('a')) $('.mobile-toc').open = false
  }
  for (const button of document.querySelectorAll('.copy-code')) {
    const node = button.closest('.snippet').querySelector('pre code')
    const icon = button.innerHTML
    let timer
    button.onclick = async () => {
      try {
        await navigator.clipboard.writeText(node.textContent)
        button.textContent = copied
        clearTimeout(timer)
        timer = setTimeout(() => (button.innerHTML = icon), 1400)
      } catch {
        getSelection().selectAllChildren(node)
      }
    }
  }

  for (const form of document.querySelectorAll('[data-program]')) {
    const output = form.querySelector('output')
    const button = form.querySelector('.run')
    const input = form.querySelector('input')
    const ready = output.textContent
    let id = 0
    form.oninput = () => {
      id++
      button.disabled = false
      output.textContent = ready
      output.className = ''
    }
    form.onsubmit = async (event) => {
      event.preventDefault()
      const current = ++id
      button.disabled = true
      output.textContent = '…'
      try {
        const url = new URL('demos/' + form.dataset.program + '.wasm', site)
        const response = await fetch(url)
        if (!response.ok) throw Error(response.status)
        const result = await execute(await response.arrayBuffer(), input?.value)
        if (current !== id) return
        output.textContent = result
        output.className = 'result'
      } catch {
        if (current !== id) return
        output.textContent = failed
        output.className = 'error'
      } finally {
        if (current === id) button.disabled = false
      }
    }
  }
}
function track() {
  let index = sections.findLastIndex(
    (h) => h.getBoundingClientRect().top <= 130,
  )
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2)
    index = anchors.length - 1
  anchors.forEach((a, i) =>
    a.classList.toggle('current', i === Math.max(0, index)),
  )
}
addEventListener('scroll', track, { passive: true })
updatePage()
track()
setupSearch()
setupNavigation({
  accepts: (path) =>
    path.startsWith(site.pathname) &&
    /^(zh\/)?(docs|std|cookbook)\/(?:[\w-]+\/)?$/.test(path.slice(site.pathname.length)),
  anchors: '.prose h2[id], .prose h3[id]',
  swap(next, path) {
    const active = next.querySelector('.tree [aria-current]')
    if (active?.getAttribute('href') !== path || !next.querySelector('aside'))
      throw Error(path)
    const translated =
      next.documentElement.lang !== document.documentElement.lang
    const sidebarY = directory.scrollTop
    if (translated || !$('.tree a[href="' + path + '"]')) {
      for (const selector of [
        '.skip',
        '.brand',
        '.docs-home',
        '.find-docs',
        '.directory summary',
        '.mobile-sections',
        '.tree',
        'dialog',
      ]) {
        $(selector).replaceWith(next.querySelector(selector))
      }
      Object.assign(document.body.dataset, next.body.dataset)
      setupSearch()
      directory.scrollTop = translated ? sidebarY : 0
    } else {
      $('.tree [aria-current]').removeAttribute('aria-current')
      $('.tree a[href="' + path + '"]').setAttribute('aria-current', 'page')
    }
    const main = next.querySelector('main')
    const previous = $('main')
    previous.replaceWith(main)
    $('aside').replaceWith(next.querySelector('aside'))
    updatePage()
    if (translated) {
      for (const form of main.querySelectorAll('[data-program]')) {
        const old = previous.querySelector(
          '[data-program="' + form.dataset.program + '"]',
        )
        if (!old) continue
        if (old.querySelector('input'))
          form.querySelector('input').value = old.querySelector('input').value
        const result = old.querySelector('output.result')
        if (result) {
          const output = form.querySelector('output')
          output.textContent = result.textContent
          output.className = 'result'
        }
      }
    }
    if (small.matches) directory.open = false
    else {
      const link = $('.tree [aria-current]').getBoundingClientRect()
      const box = directory.getBoundingClientRect()
      if (link.top < box.top) directory.scrollTop += link.top - box.top
      if (link.bottom > box.bottom)
        directory.scrollTop += link.bottom - box.bottom
    }
  },
  after: track,
})

function setupSearch() {
  const { root } = document.body.dataset
  const zh = root === site.pathname + 'zh/docs/'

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
    $('kbd').textContent = 'Ctrl K'
}
addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    $('.find-docs').click()
  }
})

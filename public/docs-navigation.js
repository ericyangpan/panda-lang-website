const metadata = [
  'meta[name="description"]',
  'link[rel="canonical"]',
  'link[rel="alternate"]',
]

export function setupNavigation({ directory, small, updatePage, track }) {
  const tree = new Map(
    [...directory.querySelectorAll('a')].map((a) => [a.pathname, a]),
  )
  const locale = document.querySelector('.locale')
  const pages = new Map()
  const positions = new Map()
  let displayed = location.pathname
  let pending = 0
  let entry = 0
  let serial = 0
  history.scrollRestoration = 'manual'

  function rememberEntry() {
    entry = ++serial
    history.replaceState({ ...history.state, docEntry: entry }, '')
  }
  rememberEntry()
  locale.hash = location.hash
  addEventListener('scroll', () => positions.set(entry, scrollY), {
    passive: true,
  })
  addEventListener('hashchange', () => {
    locale.hash = location.hash
  })

  // Only retain a few recent responses. The live sidebar never leaves the document.
  function load(path) {
    if (!pages.has(path)) {
      const response = fetch(path).then(async (res) => {
        if (
          !res.ok ||
          res.redirected ||
          !res.headers.get('content-type')?.includes('text/html')
        )
          throw Error(path)
        return res.text()
      })
      pages.set(path, response)
      if (pages.size > 6) pages.delete(pages.keys().next().value)
      response.catch(() => pages.delete(path))
    }
    return pages.get(path)
  }
  pages.set(displayed, Promise.resolve(document.documentElement.outerHTML))

  function show(html, path) {
    const next = new DOMParser().parseFromString(html, 'text/html')
    if (
      next.body.dataset.root !== document.body.dataset.root ||
      next.querySelector('.tree [aria-current]')?.getAttribute('href') !== path
    )
      throw Error(path)
    const main = next.querySelector('main')
    const aside = next.querySelector('aside')
    if (!main || !aside) throw Error(path)
    document.querySelector('main').replaceWith(main)
    document.querySelector('aside').replaceWith(aside)
    document.title = next.title
    const selector = metadata.join(',')
    document.head.querySelectorAll(selector).forEach((node) => node.remove())
    document.head.append(...next.head.querySelectorAll(selector))
    locale.setAttribute(
      'href',
      next.querySelector('.locale').getAttribute('href'),
    )
    tree.get(displayed).removeAttribute('aria-current')
    tree.get(path).setAttribute('aria-current', 'page')
    displayed = path
    updatePage()
  }

  function place(url, y) {
    const target = document.getElementById(url.hash.slice(1))
    document
      .querySelector('.linked-section')
      ?.classList.remove('linked-section')
    if (target?.matches('h2,h3')) target.classList.add('linked-section')
    if (y == null && target) target.scrollIntoView({ behavior: 'instant' })
    else scrollTo({ top: y ?? 0, behavior: 'instant' })
    track()
  }

  async function navigate(url, restore = false) {
    const task = ++pending
    const path = url.pathname
    try {
      const html = path === displayed ? null : await load(path)
      if (task !== pending) return
      if (!restore) {
        positions.set(entry, scrollY)
        if (url.href !== location.href) {
          history.pushState(null, '', url)
          rememberEntry()
        }
      }
      if (html) show(html, path)
      locale.hash = url.hash
      if (small.matches) directory.open = false
      else {
        const active = tree.get(path)
        const link = active.getBoundingClientRect()
        const box = directory.getBoundingClientRect()
        if (link.top < box.top) directory.scrollTop += link.top - box.top
        if (link.bottom > box.bottom)
          directory.scrollTop += link.bottom - box.bottom
      }
      const main = document.querySelector('main')
      main.tabIndex = -1
      main.focus({ preventScroll: true })
      place(url, restore ? positions.get(entry) : null)
    } catch {
      if (task !== pending) return
      if (restore || url.href === location.href) location.reload()
      else location.assign(url.href)
    }
  }

  document.addEventListener('click', (e) => {
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      e.shiftKey
    )
      return
    const link = e.target.closest('a[href]')
    if (!link || link.target || link.hasAttribute('download')) return
    const url = new URL(link.href)
    if (url.origin !== location.origin || !tree.has(url.pathname) || url.search)
      return
    if (
      url.pathname === displayed &&
      url.hash &&
      url.pathname === location.pathname
    ) {
      pending++
      document
        .querySelector('.linked-section')
        ?.classList.remove('linked-section')
      return
    }
    e.preventDefault()
    navigate(url)
  })
  addEventListener('popstate', (e) => {
    pending++
    if (!e.state?.docEntry) {
      rememberEntry()
      if (displayed === location.pathname) return
    } else entry = e.state.docEntry
    navigate(new URL(location.href), true)
  })
}

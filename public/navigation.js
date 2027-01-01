import { setupVersions } from './versions-ui.js'

const metadata = [
  'meta[property^="og:"]',
  'meta[name="description"]',
  'link[rel="canonical"]',
  'link[rel="alternate"]',
]

// Keep the last visible page until the entire destination is ready.
export function setupNavigation({ accepts, anchors, swap, after }) {
  const locale = document.querySelector('.locale')
  const pages = new Map()
  const positions = new Map()
  let displayed = location.pathname
  let pending = 0
  let entry = 0
  let serial = 0
  // Cross-edition history can return to a new document with an empty positions map.
  history.scrollRestoration = 'auto'

  function rememberEntry() {
    entry = ++serial
    history.replaceState({ ...history.state, pageEntry: entry }, '')
  }
  rememberEntry()
  const updateVersions = setupVersions()
  function updateLinks() {
    locale.search = location.search
    locale.hash = location.hash
    updateVersions()
  }
  updateLinks()
  addEventListener('scroll', () => positions.set(entry, scrollY), {
    passive: true,
  })
  addEventListener('hashchange', updateLinks)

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

  function readingPosition() {
    const heading = [...document.querySelectorAll(anchors)].findLast(
      (node) => node.getBoundingClientRect().top <= 130,
    )
    return (
      heading && { id: heading.id, offset: heading.getBoundingClientRect().top }
    )
  }

  function show(html, path) {
    const next = new DOMParser().parseFromString(html, 'text/html')
    if (
      !next.querySelector('.locale') ||
      new URL(next.querySelector('link[rel=canonical]').href).pathname !== path
    )
      throw Error(path)
    swap(next, path)
    document
      .querySelector('.versions')
      .replaceWith(next.querySelector('.versions'))
    document.documentElement.lang = next.documentElement.lang
    const translated = next.querySelector('.locale')
    locale.replaceChildren(...translated.childNodes)
    locale.hreflang = translated.hreflang
    locale.ariaLabel = translated.ariaLabel
    locale.title = translated.title
    // Keep the live button and its theme state across translated footers.
    const theme = document.querySelector('#theme')
    const placeholder = next.querySelector('#theme')
    theme.ariaLabel = placeholder.ariaLabel
    placeholder.replaceWith(theme)
    document.querySelector('footer').replaceWith(next.querySelector('footer'))
    document.title = next.title
    const selector = metadata.join(',')
    document.head.querySelectorAll(selector).forEach((node) => node.remove())
    document.head.append(...next.head.querySelectorAll(selector))
    locale.setAttribute('href', translated.getAttribute('href'))
    displayed = path
  }

  function place(url, y) {
    const target = document.getElementById(url.hash.slice(1))
    document
      .querySelector('.linked-section')
      ?.classList.remove('linked-section')
    if (target?.matches('h2,h3')) target.classList.add('linked-section')
    if (y == null && target) target.scrollIntoView({ behavior: 'instant' })
    else scrollTo({ top: y ?? 0, behavior: 'instant' })
    after()
  }

  async function navigate(url, restore = false) {
    const task = ++pending
    const path = url.pathname
    try {
      const html = path === displayed ? null : await load(path)
      if (task !== pending) return
      const translating = !restore && path === locale.pathname
      const mark = translating && readingPosition()
      const previousY = scrollY
      if (!restore) {
        positions.set(entry, scrollY)
        if (url.href !== location.href) {
          history.pushState(null, '', url)
          rememberEntry()
        }
      }
      if (html) show(html, path)
      updateLinks()
      const heading = mark && document.getElementById(mark.id)
      const y = heading
        ? scrollY + heading.getBoundingClientRect().top - mark.offset
        : previousY
      const main = document.querySelector('main')
      main.tabIndex = -1
      main.focus({ preventScroll: true })
      place(url, restore ? positions.get(entry) : translating ? y : null)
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
    if (
      url.origin !== location.origin ||
      (link !== locale && !accepts?.(url.pathname)) ||
      (url.search && link !== locale)
    )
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
    if (!e.state?.pageEntry) {
      rememberEntry()
      if (displayed === location.pathname) return
    } else entry = e.state.pageEntry
    navigate(new URL(location.href), true)
  })
}

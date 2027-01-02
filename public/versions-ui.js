// A snapshot can be older than the index. Only link to routes the target contains.
export function versionChoices(index, { pathname, search, hash }) {
  if (index?.format !== 1 || !Array.isArray(index.versions)) return []
  const versions = index.versions.filter(
    (v) =>
      typeof v?.version === 'string' &&
      /^\d+\.\d+\.\d+$/.test(v.version) &&
      v.path === '/v/' + v.version + '/' &&
      ['preview', 'stable', 'archive'].includes(v.status) &&
      Array.isArray(v.pages),
  )
  const preview = versions.find(
    (v) => v.version === index.preview && v.status === 'preview',
  )
  const page = pathname.replace(/^\/(?:next|v\/\d+\.\d+\.\d+)\//, '/')
  if (!preview || !/^\/(zh-Hans\/)?((docs|std|cookbook|design|about|progress|tools)\/([\w-]+\/)*)?$/.test(page)) return []
  const alias = index.default ? '/v/' + index.default + '/' : '/next/'
  const current =
    pathname === page ? alias : pathname.slice(0, -page.length) + '/'
  const zh = page.startsWith('/zh-Hans/')
  const home = zh ? '/zh-Hans/' : '/'
  const local = (en, cn) => (zh ? cn : en)
  const targets = [[page, '']]
  if (page.startsWith(home + 'cookbook/'))
    targets.push([home + 'cookbook/', local('Open the Cookbook', '查看编程实例')])
  if (page.startsWith(home + 'std/'))
    targets.push([home + 'std/', local('Open the library', '查看标准库')])
  targets.push(
    [home + 'docs/', local('Open the docs', '查看文档')],
    [home, local('Open the homepage', '打开首页')],
  )
  if (zh) targets.push(['/', '打开英文首页'])
  const badges = {
    preview: local('Preview', '预览版'),
    stable: local('Stable', '正式版'),
    archive: local('Archived', '历史版本'),
  }

  return [{ ...preview, path: '/next/' }, ...versions].flatMap((edition) => {
    const target = targets.find(([path]) => edition.pages.includes(path))
    if (!target) return []
    const [path, fallback] = target
    const { version, status } = edition
    let label = badges[status]
    if (edition.path === '/next/') label = local('Latest preview', '最新预览版')
    else if (status === 'preview') label = local('Pinned preview', '固定预览版')
    return [
      {
        version,
        current: edition.path === current,
        label,
        badge: badges[status],
        href: edition.path + path.slice(1) + (fallback ? '' : search + hash),
        note: fallback
          ? local('Page unavailable. ', '此版本没有本页，') + fallback
          : '',
      },
    ]
  })
}

function versionItem({ version, label, href, note, current }) {
  const item = document.createElement('li')
  const link = document.createElement('a')
  link.href = href
  if (current) link.setAttribute('aria-current', 'page')
  const code = document.createElement('code')
  code.textContent = 'v' + version
  link.append(code, label)
  if (note) {
    const detail = document.createElement('small')
    detail.textContent = note
    link.append(detail)
  }
  item.append(link)
  return item
}

// Loading a newer index can insert editions ahead of the focused link.
export function replaceVersionLinks(list, button, items) {
  const active = list.ownerDocument.activeElement
  const selected = list.contains(active) && active.href
  list.replaceChildren(...items)
  if (!selected) return
  const match = [...list.querySelectorAll('a')].find((a) => a.href === selected)
  const target = match || button
  target.focus()
}

export function setupVersions() {
  let index
  function update() {
    const picker = document.querySelector('.versions')
    const list = picker.querySelector('ul')
    picker.onfocusout = (event) => {
      if (event.relatedTarget && !picker.contains(event.relatedTarget))
        list.hidePopover?.()
    }
    list.onclick = () => list.hidePopover?.()
    const choices = versionChoices(index, location)
    const current = choices.find((item) => item.current)
    if (
      !current ||
      current.version !== picker.dataset.version ||
      current.note
    ) {
      // A stale or unavailable index must not label this page as another version.
      for (const link of list.querySelectorAll('[data-version-link]')) {
        if (
          link.pathname.startsWith('/next/') &&
          document.body.classList.contains('documentation')
        )
          continue
        link.search = location.search
        link.hash = location.hash
      }
      return
    }
    const button = picker.querySelector('button')
    button.querySelector('span').textContent = current.badge
    button.ariaLabel =
      list.ariaLabel + ', v' + current.version + ' ' + current.badge
    replaceVersionLinks(list, button, choices.map(versionItem))
  }
  async function load() {
    try {
      const response = await fetch('/versions.json')
      if (!response.ok) return
      index = await response.json()
    } catch {
      return // Both pre-rendered links still work without the index.
    }
    update()
  }
  load()
  return update
}

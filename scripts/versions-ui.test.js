import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { replaceVersionLinks, versionChoices } from '../public/versions-ui.js'

const read = (path) => readFileSync('dist' + path, 'utf8')
const url = (path) => new URL(path, 'https://panda.yangpan.com')
const pages = [
  '/',
  '/zh/',
  '/docs/',
  '/zh/docs/',
  '/std/math/',
  '/zh/std/math/',
]
const preview = {
  version: '2.0.0',
  path: '/v/2.0.0/',
  status: 'preview',
  pages,
}
const archive = {
  version: '1.0.0',
  path: '/v/1.0.0/',
  status: 'archive',
  pages,
}
const index = {
  format: 1,
  preview: '2.0.0',
  default: null,
  versions: [preview, archive],
}

test('each page has a localized, script-free preview and pinned link', () => {
  const { compiler } = JSON.parse(read('/capabilities.json'))
  for (const [, location] of read('/sitemap.xml').matchAll(
    /<loc>([^<]+)<\/loc>/g,
  )) {
    const { pathname } = new URL(location)
    const zh = pathname.startsWith('/zh/')
    const trigger =
      (zh ? '选择版本' : 'Choose version') +
      ', v' +
      compiler +
      (zh ? ' 预览版' : ' Preview')
    for (const root of ['', '/next', '/v/' + compiler]) {
      const html = read(root + pathname + 'index.html')
      assert.ok(
        html.includes(
          'popovertarget="version-list" aria-label="' + trigger + '"',
        ),
      )
      assert.ok(html.includes('id="version-list" popover="auto"'))
      const links = [...html.matchAll(/data-version-link href="([^"]+)"/g)]
      assert.deepEqual(
        links.map((m) => m[1]),
        [zh ? '/next/zh/' : '/next/', '/v/' + compiler + pathname],
      )
    }
  }
})

test('version links follow the page, language, query and fragment across editions', () => {
  for (const path of pages) {
    const target = path + '?q=a%20b&tag=2#api-std.math.abs'
    const roots = ['/next', '/v/2.0.0', '/v/1.0.0']
    for (const root of ['', ...roots]) {
      const choices = versionChoices(index, url(root + target))
      assert.deepEqual(
        choices.map((item) => item.href),
        roots.map((prefix) => prefix + target),
      )
      assert.deepEqual(
        choices.filter((item) => item.current).map((item) => item.href),
        [(root || '/next') + target],
      )
      assert.equal(
        choices[0].label,
        path.startsWith('/zh/') ? '最新预览版' : 'Latest preview',
      )
    }
  }
  const stable = { ...archive, status: 'stable' }
  const released = {
    ...index,
    default: stable.version,
    versions: [preview, stable],
  }
  assert.equal(
    versionChoices(released, url('/')).find((item) => item.current).label,
    'Stable',
  )
  assert.equal(
    versionChoices(released, url('/next/')).find((item) => item.current).label,
    'Latest preview',
  )
})

test('a missing page identifies its fallback and drops unrelated query and anchor', () => {
  for (const [page, fallback, note] of [
    ['/std/math/', '/std/', 'Page unavailable. Open the library'],
    ['/zh/std/math/', '/zh/docs/', '此版本没有本页，查看文档'],
    ['/zh/docs/', '/zh/', '此版本没有本页，打开首页'],
    ['/zh/docs/', '/', '此版本没有本页，打开英文首页'],
  ]) {
    const old = { ...archive, pages: [fallback, '/'] }
    const options = versionChoices(
      { ...index, versions: [preview, old] },
      url('/next' + page + '?src=a#example'),
    )
    assert.equal(options.at(-1).href, '/v/1.0.0' + fallback)
    assert.equal(options.at(-1).note, note)
  }
})

test('invalid indexes or unsafe archive paths never supply a destination', () => {
  for (const value of [
    null,
    {},
    { ...index, format: 2 },
    { ...index, versions: [archive] },
  ])
    assert.deepEqual(versionChoices(value, url('/')), [])
  for (const invalid of [
    null,
    { ...archive, path: '//other.invalid/' },
    { ...archive, version: '../other', path: '/v/../other/' },
    { ...archive, status: 'unverified' },
    { ...archive, pages: ['//other.invalid/'] },
  ]) {
    const choices = versionChoices(
      { ...index, versions: [preview, invalid] },
      url('/'),
    )
    assert.deepEqual(
      choices.map((item) => item.href),
      ['/next/', '/v/2.0.0/'],
    )
  }
})

test('an arriving index keeps focus on the same destination or the trigger', () => {
  let focused
  const link = (href) => ({ href, focus() { focused = this } })
  const button = link(null)
  const older = link('/v/1.0.0/zh/docs/?q=panda#examples')
  const first = link('/next/zh/docs/')
  const added = link('/v/2.0.0/zh/docs/')
  const updated = link(older.href)
  const list = {
    ownerDocument: { activeElement: older },
    contains(item) { return this.links.includes(item) },
    replaceChildren(...items) { this.links = items },
    querySelectorAll() { return this.links },
    links: [first, older],
  }
  replaceVersionLinks(list, button, [first, added, updated])
  assert.equal(focused, updated)
  list.ownerDocument.activeElement = updated
  replaceVersionLinks(list, button, [first, added])
  assert.equal(focused, button)
  focused = null
  list.ownerDocument.activeElement = button
  replaceVersionLinks(list, button, [first, added, updated])
  assert.equal(focused, null)
})

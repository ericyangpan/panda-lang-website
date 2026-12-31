import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'

const read = (name) => readFileSync('dist' + name, 'utf8')
const base = 'https://panda.yangpan.com'
const paths = [...read('/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (m) => new URL(m[1]).pathname,
)
const pages = new Map(paths.map((path) => [path, read(path + 'index.html')]))
const ids = new Map(
  [...pages].map(([path, html]) => [
    path,
    [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]),
  ]),
)
function checkLink(href, path = '/') {
  const url = new URL(href, base + path)
  assert.equal(url.origin, base)
  if (!url.pathname.endsWith('/')) {
    assert.ok(existsSync('dist' + url.pathname), href)
    return
  }
  assert.ok(pages.has(url.pathname), href)
  if (url.hash)
    assert.ok(
      ids.get(url.pathname).includes(url.hash.slice(1)),
      path + ' -> ' + href,
    )
}

const inEdition = (path, root) =>
  path.startsWith(root) || path.startsWith(root.replace('/docs/', '/std/'))

test('all HTML links, files and anchors resolve', () => {
  for (const [path, html] of pages) {
    const headings = ids.get(path)
    assert.equal(headings.length, new Set(headings).size, path)
    for (const [, href] of html.matchAll(/\s(?:href|src)="([^"]+)"/g))
      checkLink(href, path)
    assert.doesNotMatch(html, /\{\{(api|demo):|\/Users\/|\/private\/tmp\//)
  }
})
test('every article has matching translations, Markdown and index entries', () => {
  const full = read('/llms-full.txt')
  const index = read('/llms.txt')
  for (const locale of ['en', 'zh']) {
    const root = locale === 'en' ? '/docs/' : '/zh/docs/'
    const local = paths.filter((p) => inEdition(p, root))
    assert.equal(
      local.length,
      readdirSync('docs/' + locale).filter((f) => f.endsWith('.md')).length,
    )
    for (const path of local) {
      const text = read(path + 'index.md')
      assert.ok(index.includes(base + path + 'index.md)'))
      assert.ok(full.includes(text))
      assert.doesNotMatch(text, /\{\{(api|demo):|\{#[-\w]+\}/)
      assert.deepEqual(ids.get(path), ids.get(path.replace(/^\/zh\//, '/')))
      for (const [, href] of text.matchAll(/\]\((https:\/\/[^)]+)\)/g))
        checkLink(href)
    }
    const entries = JSON.parse(read(root + 'search.json'))
    for (const { href, text } of entries) {
      assert.ok(inEdition(href, root))
      assert.ok(text)
      checkLink(href)
    }
    const indexed = new Set(entries.map((e) => e.href))
    for (const path of local) {
      assert.ok(indexed.has(path))
      for (const [, id] of pages.get(path).matchAll(/<h[23] id="([^"]+)"/g))
        assert.ok(indexed.has(path + '#' + id))
    }
  }
})
test('each catalog symbol and example is published in both languages', () => {
  const catalog = JSON.parse(read('/capabilities.json'))
  const demos = readdirSync('examples')
    .map((f) => f.replace(/\.panda$/, ''))
    .sort()
  for (const root of ['/docs/', '/zh/docs/']) {
    const local = paths.filter((path) => inEdition(path, root))
    const symbols = local.flatMap((path) =>
      [...read(path + 'index.md').matchAll(/^### (.+)$/gm)].map((m) => m[1]),
    )
    assert.deepEqual(symbols.sort(), catalog.symbols.map((s) => s.name).sort())
    const programs = local.flatMap((path) =>
      [...pages.get(path).matchAll(/data-program="(\w+)"/g)].map((m) => m[1]),
    )
    assert.deepEqual(programs.sort(), demos)
    for (const name of programs) {
      assert.ok(existsSync('dist/demos/' + name + '.wasm'))
      assert.ok(
        read('/llms-full.txt').includes(
          readFileSync('examples/' + name + '.panda', 'utf8'),
        ),
      )
    }
  }
})

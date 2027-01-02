import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { marked } from 'marked'
import { buildEditions, editionLink, markdownLinks } from './editions.js'

const base = 'https://dotpanda.dev'
const read = (path) => readFileSync('dist' + path, 'utf8')
const { compiler } = JSON.parse(read('/capabilities.json'))
const sitemap = (root) =>
  [...read(root + '/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
const paths = sitemap('').map((href) => new URL(href).pathname)

const indexed = path => !path.startsWith('/zh-Hans/') && !/^\/cookbook\/[^/]+\//.test(path)

const agentFiles = ['capabilities.json', 'std/examples.json', 'cookbook/examples.json', 'llms.txt', 'llms-full.txt']
const pins = new Set(agentFiles.map((file) => base + '/v/' + compiler + '/' + file))

function agentPin(page, href) {
  return (
    (page === '/next/llms.txt' || page === '/next/llms-full.txt') &&
    pins.has(href)
  )
}

test('only the two preview agent documents may link to these exact compiler files', () => {
  const pinned = base + '/v/' + compiler + '/'
  for (const page of ['/next/llms.txt', '/next/llms-full.txt']) {
    for (const name of agentFiles) {
      assert.ok(agentPin(page, pinned + name))
      assert.ok(!agentPin(page, base + '/v/0.19.0/' + name))
      assert.ok(!agentPin(page, pinned + name + '?other=1'))
      assert.ok(!agentPin('/next/docs/agents/index.md', pinned + name))
    }
    assert.ok(!agentPin(page, pinned + 'docs/index.md'))
  }
})

test('local links retain the query, fragment and explicit edition', () => {
  const convert = (url) => editionLink(url, base, '/next')
  for (const url of [
    '#anchor',
    './runtime.js',
    '//cdn.example.com/style.css',
    base + '.example.org/',
    'https://github.com/panda-prime/panda',
    '/versions.json?format=json',
    base + '/versions.json',
    '/v/0.25.0/zh-Hans/docs/',
    base + '/next/std/',
  ])
    assert.equal(convert(url), url)
  assert.equal(convert(base + '?a=b#start'), base + '/next/?a=b#start')
  for (const origin of ['', base]) {
    const page = '/zh-Hans/docs/?lang=zh-Hans#start'
    assert.equal(convert(origin + page), origin + '/next' + page)
  }
})

test('Markdown preserves inline, indented and fenced example text', () => {
  const sample = '[example](/docs/?x=1#here)'
  const code = [
    '`' + sample + '`',
    '``' + sample + '`x``',
    '\\' + sample,
    '    ' + sample,
    '```panda\n' + sample + '\n```',
    '~~~sh\n' + sample + '\n~~~',
  ].join('\n\n')
  const article = code + '\n\n' + sample + '\n'
  const windows = article.replaceAll('\n', '\r\n')
  assert.equal(markdownLinks(windows, (url) => url), windows)
  assert.equal(
    markdownLinks(article, (url) => '/next' + url),
    code + '\n\n[example](/next/docs/?x=1#here)\n',
  )
})

test('edition directories cannot escape their root', () => {
  assert.throws(() => buildEditions(base, '../outside'), /Invalid compiler/)
})

test('legacy library routes and content types include both version roots', () => {
  for (const root of ['/next', '/v/:version']) {
    for (const lang of ['/', '/zh-Hans/']) {
      const prefix = root + lang
      assert.ok(read('/_headers').includes(prefix + 'std/*.md\n  Content-Type: text/markdown'))
      for (const suffix of ['/', '/index.md'])
        assert.ok(read('/_redirects').includes(
          prefix + 'docs/math' + suffix + ' ' + prefix + 'std/math' + suffix + ' 301\n',
        ))
    }
  }
})

for (const root of ['/next', '/v/' + compiler]) {
  const ids = new Map()
  for (const path of paths) {
    const html = read(root + path + 'index.html')
    ids.set(root + path, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])))
  }

  function check(href, page = root + '/') {
    const url = new URL(href, base + page)
    if (url.origin !== base) return
    const target = url.pathname
    const message = page + ' -> ' + href
    if (target !== '/versions.json')
      assert.ok(target.startsWith(root + '/') || agentPin(page, href), message)
    if (!target.endsWith('/')) {
      assert.ok(existsSync('dist' + target), message)
      return
    }
    assert.ok(ids.has(target), message)
    if (url.hash) assert.ok(ids.get(target).has(decodeURIComponent(url.hash.slice(1))), message)
  }

  test(root + ' keeps navigation, assets and translations in this edition', () => {
    assert.deepEqual(sitemap(root), paths.map((path) => base + root + path))
    assert.ok(read(root + '/robots.txt').includes(base + root + '/sitemap.xml'))
    for (const path of [...paths, '/404.html']) {
      const file = path.endsWith('/') ? path + 'index.html' : path
      const html = read(root + file)
      for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
        if (tag.includes('data-version-link')) continue
        for (const [, href] of tag.matchAll(/\s(?:href|src|data-root)="([^"]+)"/g))
          check(href, root + path)
        if (/property="og:(?:image|url)"/.test(tag))
          check(tag.match(/content="([^"]+)"/)[1])
      }
      if (file === '/404.html') continue
      assert.ok(html.includes('rel="canonical" href="' + base + root + path + '"'))
      const other = path.startsWith('/zh-Hans/') ? path.slice('/zh-Hans'.length) : '/zh-Hans' + path
      assert.ok(html.includes('class="locale" href="' + root + other + '"'))
      const code = /<code>[\s\S]*?<\/code>/g
      assert.deepEqual(html.match(code), read(file).match(code), file)
    }
    for (const file of readdirSync('dist' + root)) {
      const path = root + '/' + file
      if (file.endsWith('.css'))
        for (const [, url] of read(path).matchAll(/url\(["']?([^)"']+)/g))
          check(url, path)
      if (file.endsWith('.js'))
        for (const [, url] of read(path).matchAll(/(?:import|from) ['"]([^'"]+)['"]/g))
          check(url, path)
    }
    for (const skipped of ['next', 'v', '_redirects', '_headers', 'versions.json'])
      assert.ok(!existsSync('dist' + root + '/' + skipped))
  })

  test(root + ' keeps Markdown, agent documents and search targets local', () => {
    const full = read(root + '/llms-full.txt')
    const index = read(root + '/llms.txt')
    const checkMarkdown = (text, page) =>
      marked.walkTokens(marked.lexer(text), (token) => {
        if (token.type === 'link' || token.type === 'image')
          check(token.href, page)
      })
    checkMarkdown(index, root + '/llms.txt')
    checkMarkdown(full, root + '/llms-full.txt')
    for (const path of paths) {
      if (path === '/' || path === '/zh-Hans/') continue
      const file = root + path + 'index.md'
      checkMarkdown(read(file), file)
    }
    for (const file of ['/docs/search.json', '/zh-Hans/docs/search.json']) {
      const records = JSON.parse(read(root + file))
      assert.deepEqual(records, JSON.parse(read(file)).map((item) => ({
        ...item, href: root + item.href,
      })))
      for (const item of records) check(item.href)
    }
  })

  test(root + ' changes only the URLs in the machine-readable API data', () => {
    assert.equal(read(root + '/capabilities.json'), read('/capabilities.json'))
    const file = '/std/examples.json'
    const expected = JSON.parse(read(file))
    const local = (href) => href.replace(base, base + root)
    expected.licenseUrl = local(expected.licenseUrl)
    for (const item of Object.values(expected.examples)) {
      for (const key of ['url', 'zhUrl']) {
        item[key] = local(item[key])
        check(item[key])
      }
    }
    assert.deepEqual(JSON.parse(read(root + file)), expected)
  })

  test(root + ' runs every local WebAssembly demo with the bundled host', async () => {
    const { execute } = await import('../dist' + root + '/runtime.js')
    const demos = JSON.parse(readFileSync('examples/demos/cases.json', 'utf8'))
    for (const [name, input, output] of demos) {
      const file = '/demos/' + name + '.wasm'
      const bytes = readFileSync('dist' + root + file)
      assert.deepEqual(bytes, readFileSync('dist' + file))
      assert.equal(await execute(bytes, input), output, name)
    }
  })
}

for (const root of ['', '/next', '/v/' + compiler]) {
  test((root || '/') + ' serves an English guide and the complete English reference', () => {
    const guide = read(root + '/llms.txt')
    const full = read(root + '/llms-full.txt')
    const cookbook = read(root + '/cookbook/index.md')
    for (const text of [guide, full]) {
      assert.doesNotMatch(text, /\p{Script=Han}|\/zh-Hans\/|bilingual Markdown/u)
      assert.ok(text.includes('panda verify --json'))
    }
    const articles = new Set(full.split('\n---\n\n').slice(1).map(article => article.trimEnd()))
    const english = paths.filter(path => path !== '/' && !path.startsWith('/zh-Hans/'))
    assert.equal(articles.size, english.length)
    for (const path of english) {
      const file = root + path + 'index.md'
      assert.equal(guide.includes(base + file), indexed(path), file)
      if (!indexed(path)) assert.ok(cookbook.includes(base + root + path + ')'), path)
      const md = read(file)
      const expected = md.replace(/^\p{Script=Han} · /gmu, '')
        .replaceAll('熊猫', '☆★').replaceAll('猫', '★')
      assert.ok(articles.has(expected.trimEnd()), file)
    }
  })
}

import { loadExamples, demos } from './examples.js'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { icon } from './icons.js'

const read = (name) => readFileSync('dist' + name, 'utf8')
const { compiler } = JSON.parse(read('/capabilities.json'))
const base = 'https://dotpanda.dev'
const repositories = [
  'https://github.com/panda-prime/panda',
  'https://github.com/panda-prime/tooling',
  'https://github.com/panda-prime/website',
]
const { version } = JSON.parse(readFileSync('release/macos/release.json', 'utf8'))
const releases = 'https://github.com/panda-prime/panda/releases'
const installer = `${releases}/download/v${version}/Panda-${version}-macOS-arm64.pkg`
const releaseLinks = [`${releases}/tag/v${version}`, installer, installer + '.sha256']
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
  if (url.href === repositories[1] + '/blob/main/README.zh-Hans.md') return
  if (repositories.includes(url.href) || releaseLinks.includes(url.href)) return
  assert.equal(url.origin, base)
  for (const edition of ['/next/', '/v/' + compiler + '/']) {
    if (!url.pathname.startsWith(edition)) continue
    assert.ok(existsSync('dist' + url.pathname + 'index.html'), href)
    url.pathname = url.pathname.slice(edition.length - 1)
    break
  }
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

test('the static shell works with the site CSP and exposes the same navigation on every page', () => {
  for (const [path, html] of pages) {
    const home = path.startsWith('/zh-Hans/') ? '/zh-Hans/' : '/'
    const nav = html.match(/<nav id="navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1]
    assert.ok(nav, path)
    assert.deepEqual([...nav.matchAll(/href="([^"]+)"/g)].map(m => m[1]), [
      path === home ? '#guide' : home + '#guide',
      ...['docs/', 'std/', 'cookbook/', 'tools/'].map(slug => home + slug),
    ], path)
    assert.match(html, /<link rel="stylesheet" href="\/style\.css"/, path)
    assert.doesNotMatch(html, /<style\b|\sstyle="|<script\b(?![^>]*\bsrc="\/[^"]+")/i, path)
    assert(html.includes('data-root="' + home + 'docs/"'), path)
    assert(html.includes('aria-controls="navigation"'), path)
    assert(html.includes('aria-haspopup="dialog"'), path)
  }
})

test('every page has an accessible icon-only link to its translation', () => {
  for (const [path, html] of pages) {
    const zh = path.startsWith('/zh-Hans/')
    const target = zh ? path.slice('/zh-Hans'.length) : '/zh-Hans' + path
    const label = zh ? '切换到英文' : 'Switch to Chinese'
    const link = html.match(/<a class="locale" ([^>]+)>(.*?)<\/a>/)
    assert.ok(link, path)
    assert.ok(link[1].includes(`href="${target}"`), path)
    assert.ok(link[1].includes(`aria-label="${label}"`), path)
    assert.equal(link[2], icon('languages'), path)
  }
})

test('all HTML links, files and anchors resolve', () => {
  for (const [path, html] of pages) {
    const headings = ids.get(path)
    assert.equal(headings.length, new Set(headings).size, path)
    for (const [, href] of html.matchAll(/\s(?:href|src)="([^"]+)"/g))
      checkLink(href, path)
    assert.doesNotMatch(html, /\{\{(api|demo):|\/Users\/|\/private\/tmp\//)
  }
})
test('both home pages link to the public projects and current installation guide', () => {
  for (const path of ['/', '/zh-Hans/']) {
    const html = pages.get(path)
    const faq = html.split('id="faq"')[1].split('</section>')[0]
    for (const href of repositories) assert(faq.includes('href="' + href + '"'))
    for (const detail of [compiler, '.panda', path + 'docs/projects/#install'])
      assert(faq.includes(detail), path + ' ' + detail)
    assert(pages.get(path + 'docs/editor/').includes(repositories[1]))
  }
})

test('current pages and agent docs omit obsolete source migration instructions', () => {
  for (const [path, html] of pages)
    assert.doesNotMatch(html, /\b0\.19\.0\b|\.pnd\b/, path)
  assert.doesNotMatch(read('/llms-full.txt'), /\b0\.19\.0\b|\.pnd\b/)
})

test('all editions and machine-readable examples reference the project license', () => {
  const notice = readFileSync('LICENSE', 'utf8')
  assert.match(notice, /^MIT License\n/)
  assert.equal(read('/LICENSE.txt'), notice)
  const { license, licenseUrl } = JSON.parse(read('/std/examples.json'))
  assert.equal(license, 'MIT')
  assert.equal(licenseUrl, base + '/LICENSE.txt')
  assert(read('/llms.txt').includes(licenseUrl))
  for (const [path, html] of pages) {
    assert(html.includes('href="/LICENSE.txt" rel="license"'), path)
    if (path !== '/' && path !== '/zh-Hans/')
      assert(read(path + 'index.md').includes(licenseUrl), path)
  }
})

test('every article has matching translations, Markdown and local search entries', () => {
  for (const locale of ['en', 'zh-Hans']) {
    const root = locale === 'en' ? '/docs/' : '/zh-Hans/docs/'
    const original = paths.filter((p) => inEdition(p, root))
    const local = original.concat(paths.filter((p) => p.startsWith(root.replace('/docs/', '/cookbook/'))))
    assert.equal(
      original.length,
      readdirSync('docs/' + locale).filter((f) => f.endsWith('.md')).length,
    )
    for (const path of local) {
      const text = read(path + 'index.md')
      assert.ok(text.includes(base + path + ')'), path)
      assert.doesNotMatch(text, /\{\{(api|demo):|\{#[-\w]+\}/)
      assert.deepEqual(ids.get(path), ids.get(path.replace(/^\/zh-Hans\//, '/')))
      for (const [, href] of text.matchAll(/\]\((https:\/\/[^)]+)\)/g))
        checkLink(href)
    }
    const entries = JSON.parse(read(root + 'search.json'))
    for (const { href, text } of entries) {
      assert.ok(local.includes(href.split('#')[0]) || href === root.replace('/docs/', '/tools/'), href)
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
test('code blocks identify the right files in both languages', () => {
  for (const root of ['/', '/zh-Hans/']) {
    for (const [slug, file] of [
      ['docs/diagnostics', 'broken.panda'],
      ['docs/tests', 'src/math/square.panda'],
      ['std/json', 'src/main.panda'],
      ['std/text', 'example.panda'],
    ]) {
      const page = pages.get(root + slug + '/')
      assert(page.includes('aria-label="' + file + '"'), slug)
      assert(page.includes('>' + file + '<button'), slug)
    }
  }
  for (const [path, html] of pages)
    for (const [pre] of html.matchAll(/<pre\b[^>]*>/g)) {
      assert.match(pre, /role="region"/, path)
      assert.match(pre, /tabindex="0"/, path)
      assert.match(pre, /aria-label="[^"]+"/, path)
    }
})

test('each catalog symbol and example is published in both languages', () => {
  const catalog = JSON.parse(read('/capabilities.json'))
  const summaries = JSON.parse(readFileSync('docs/symbols.json', 'utf8'))
  const names = catalog.symbols.map((symbol) => symbol.name).sort()
  for (const root of ['/docs/', '/zh-Hans/docs/']) {
    const local = paths.filter((path) => inEdition(path, root))
    const symbols = local.flatMap((path) =>
      [...read(path + 'index.md').matchAll(/^### (.+)$/gm)].map((m) => m[1]),
    )
    assert.deepEqual(symbols.sort(), names)
    const locale = root === '/docs/' ? 'en' : 'zh-Hans'
    const results = JSON.parse(read(root + 'search.json')).filter((entry) =>
      entry.href.includes('#api-'),
    )
    // Include the full receiver name so the two JSON path methods stay distinct.
    assert.deepEqual(results.map((entry) => entry.title).sort(), names)
    for (const { title, text } of results)
      assert.ok(text.includes(summaries[title][locale]), locale + ' ' + title)
    const programs = local.flatMap((path) =>
      [...pages.get(path).matchAll(/data-program="(\w+)"/g)].map((m) => m[1]),
    )
    assert.deepEqual(programs.sort(), demos)
    for (const name of programs) {
      assert.ok(existsSync('dist/demos/' + name + '.wasm'))
      assert.ok(
        read('/llms-full.txt').includes(
          readFileSync('examples/demos/' + name + '.panda', 'utf8'),
        ),
      )
    }
  }
})

test('both editions redirect legacy library pages and Markdown', () => {
  const rules = new Set(read('/_redirects').trim().split('\n'))
  for (const language of ['/', '/zh-Hans/']) {
    for (const slug of ['collections', 'text', 'math', 'json', 'host']) {
      for (const suffix of ['', '/', '/index.md']) {
        const old = language + 'docs/' + slug + suffix
        const path = language + 'std/' + slug + (suffix || '/')
        assert.ok(rules.has(old + ' ' + path + ' 301'), old)
        checkLink(path)
      }
    }
  }
})

test('every callable has matching source and output in HTML, Markdown and JSON', () => {
  const catalog = JSON.parse(read('/capabilities.json'))
  const { compiler, examples } = JSON.parse(read('/std/examples.json'))
  assert.equal(compiler, catalog.compiler)
  const names = catalog.symbols
    .filter((s) => s.kind === 'function')
    .map((s) => s.name)
    .sort()
  assert.deepEqual(Object.keys(examples).sort(), names)
  assert.deepEqual(Object.keys(loadExamples()).sort(), names)
  for (const [name, example] of Object.entries(examples)) {
    const { url, zhUrl, source, output, command } = example
    assert.ok(source.includes('fn main()') && source.endsWith('\n'), name)
    const call = name.split('.').at(-1)
    assert.ok(source.includes(call + '(') || source.includes(call + '['), name)
    assert.ok(command.includes('example.panda'), name)
    for (const link of [url, zhUrl]) {
      checkLink(link)
      const { pathname, hash } = new URL(link)
      const md = read(pathname + 'index.md')
        .split('### ' + name + '\n')[1]
        .split('\n##')[0]
      assert.ok(md.includes('```panda\n' + source + '```'), name)
      assert.ok(md.includes('```text\n' + output + '\n```'), name)
      const html = pages
        .get(pathname)
        .split('id="' + hash.slice(1) + '"')[1]
        .split('</section>')[0]
      const text = html
        .replace(/<[^>]+>/g, '')
        .replaceAll('&lt;', '<')
        .replaceAll('&gt;', '>')
        .replaceAll('&amp;', '&')
      assert.ok(text.includes(source.trimEnd()) && text.includes(output), name)
      assert.match(html, /class="copy-code"/)
    }
  }
})

test('Panda and Bamboo share downloadable marks, colors and versioned design pages', () => {
  const palette = JSON.parse(read('/assets/brand/palette.json'))
  const preview = JSON.parse(read('/versions.json')).versions[0]
  for (const home of ['/', '/zh-Hans/']) {
    const path = home + 'design/'
    const page = pages.get(path)
    assert(preview.pages.includes(path))
    assert(preview.pages.includes(home + 'about/'))
    assert(pages.get(home + 'about/').includes('href="' + path + '"'))
    for (const root of [home, home + 'docs/', home + 'std/']) {
      const html = pages.get(root)
      assert(!html.includes('href="' + path + '"'))
      assert(html.includes('href="/assets/brand/panda.svg"'))
      assert(!html.includes('🐼'))
    }
    for (const file of ['panda.svg', 'bamboo.svg', 'panda-ink.svg', 'panda-paper.svg',
      'dotpanda-ink.svg', 'dotpanda-paper.svg',
      'bamboo-ink.svg', 'bamboo-paper.svg', 'panda.css', 'palette.json']) {
      const asset = '/assets/brand/' + file
      assert(page.includes('href="' + asset + '" download'))
      assert(read(path + 'index.md').includes(base + asset))
    }
    for (const hex of Object.values(palette)) {
      assert(page.includes(hex))
      assert(read('/assets/brand/panda.css').includes(hex))
      assert(read('/style.css').toUpperCase().includes(hex))
    }
  }
})

test('the icon, standalone lettering, and actions use the same vermilion', () => {
  const { vermilion } = JSON.parse(read('/assets/brand/palette.json'))
  assert.equal(vermilion, '#CA3623')
  for (const name of ['panda', 'dotpanda-ink', 'dotpanda-paper']) {
    const svg = read('/assets/brand/' + name + '.svg')
    const dot = svg.match(/<circle [^>]*fill="([^"]+)"/)
    assert.equal(dot?.[1], vermilion, name)
  }
  for (const file of ['/style.css', '/assets/brand/panda.css'])
    assert.match(read(file), new RegExp('--vermilion:\\s*' + vermilion + '[;}]', 'i'))
  assert.match(read('/style.css'), /--action:\s*var\(--vermilion\)[;}]/)
})

test('only standalone Panda lettering includes the vermilion dot', () => {
  assert.equal(read('/assets/brand/panda.svg').match(/<circle /g)?.length, 1)
  for (const [path, html] of pages) {
    const brands = [...html.matchAll(/<a class="brand"[^>]*>(.*?)<\/a>/g)]
    assert(brands.length, path)
    for (const [, pair] of brands) {
      assert(pair.includes('class="brand-mark"'), path)
      assert(pair.includes('viewBox="32 0 368 99"'), path)
      assert(!pair.includes('<circle '), path)
    }
  }
  for (const home of ['/', '/zh-Hans/']) {
    assert.match(pages.get(home), /<h1 [^>]*><svg [^>]*><title>\.Panda<\/title><circle /)
    assert(pages.get(home + 'design/').includes('src="/assets/brand/panda-ink.svg"'))
  }
  for (const tone of ['ink', 'paper']) {
    assert(!read('/assets/brand/panda-' + tone + '.svg').includes('<circle '))
    assert(read('/assets/brand/dotpanda-' + tone + '.svg').includes('<circle '))
  }
})

test('home and About share the same introduction in each language', () => {
  for (const home of ['/', '/zh-Hans/']) {
    const intro = pages.get(home).match(/<meta name="description" content="([^"]+)"/)[1]
    const about = home + 'about/'
    for (const path of [home, about]) assert(pages.get(path).includes(`<p>${intro}</p>`))
    assert(read(about + 'index.md').includes(intro))
  }
})

test('the About heading pairs the first and last letters of Panda with People and Agents', () => {
  for (const path of ['/about/', '/zh-Hans/about/']) {
    const heading = pages.get(path).match(/<h2 class="name-equation"[^>]*>(.*?)<\/h2>/)[1]
    const text = heading.replace(/<[^>]+>/g, '')
    assert.equal(text, 'Panda = People and Agents')
    assert(read(path + 'index.md').includes('## ' + text))
    for (const [role, letter, word] of [['people', 'P', 'People'], ['agents', 'a', 'Agents']]) {
      for (const part of [letter, word]) assert(heading.includes(`<span class="${role}">${part}</span>`))
    }
  }
})

test('the header links to the source and the footer leads to About and theme settings', () => {
  for (const [path, html] of pages) {
    const home = path.startsWith('/zh-Hans/') ? '/zh-Hans/' : '/'
    const header = html.split('<header>')[1].split('</header>')[0]
    const footer = html.split('<footer class="wrap">')[1].split('</footer>')[0]
    assert(header.includes('class="github-link" href="' + repositories[0] + '" aria-label="GitHub"'), path)
    assert(!header.includes('id="theme"'), path)
    assert(footer.includes('id="theme"'), path)
    assert(footer.includes('href="' + home + 'about/"'), path)
    assert.equal(html.includes('href="' + home + 'design/"'), path === home + 'about/', path)
  }
})

test('Mac compatibility notes match the measured exceptions in both languages', () => {
  const { sourceOnlyDemos, sourceOnlyExamples, sourceOnlyTasks } =
    JSON.parse(readFileSync('release/macos/compatibility.json', 'utf8'))
  const expected = sourceOnlyDemos.length + sourceOnlyExamples.length + sourceOnlyTasks.length
  for (const locale of ['/', '/zh-Hans/']) {
    const note = locale === '/' ? 'build the preview from source' : '从源码构建预览版'
    let total = 0
    for (const [path, html] of pages) {
      if (!path.startsWith(locale) || !/^(docs|std|cookbook)\//.test(path.slice(locale.length))) continue
      const article = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1]
      const markdown = read(path + 'index.md')
      const count = markdown.split(note).length - 1
      assert.equal(article.split(note).length - 1, count, path)
      const task = path.match(/\/cookbook\/([^/]+)\/$/)?.[1]
      if (task) assert.equal(count, Number(sourceOnlyTasks.includes(task)), path)
      if (count) {
        for (const output of [article, markdown]) assert(output.includes('docs/projects/#install'), path)
      }
      total += count
    }
    assert.equal(total, expected)
    const guide = read(locale + 'docs/projects/index.md')
    assert(guide.includes('previewSources.compiler'))
    assert(guide.includes('Panda ' + compiler) && guide.includes('Panda ' + version))
    assert(guide.includes(releaseLinks[0]) && guide.includes('.pkg.sha256'))
    assert(!guide.includes('{{macVersion}}'))
  }
})

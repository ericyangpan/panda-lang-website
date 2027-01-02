import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { marked } from 'marked'
import { changes } from './changes.js'
import { verifyHover } from './standard-calls.js'
import {
  catalog,
  demos,
  program,
  invocation,
  loadExamples,
} from './examples.js'
import { highlight } from './highlight.js'

const read = (path) => readFileSync(path, 'utf8')
const commands = JSON.parse(read('examples/guides/commands.json'))

test('same-version compiler changes and additions require review', () => {
  const previous = {
    compiler: '0.1',
    language: { reservedWords: ['if'] },
    symbols: [
      { name: 'old', signature: 'old()' },
      { name: 'f', uses: [] },
    ],
  }
  const next = {
    compiler: '0.1',
    language: { reservedWords: ['if', 'with'] },
    symbols: [
      { name: 'f', uses: ['Clock'] },
      { name: 'g', signature: 'g()' },
    ],
  }
  assert.deepEqual(changes(previous, next), [
    '~ f.uses [] -> ["Clock"]',
    '+ g g()',
    '- old old()',
    '~ language.reservedWords ["if"] -> ["if","with"]',
  ])
  assert.deepEqual(changes(catalog, structuredClone(catalog)), [])
})

test('example file setup cannot escape the working directory', () => {
  for (const config of [
    { read: '../secret' },
    { create: '/tmp/test' },
    { list: 'items', files: ['../secret'] },
    { http: { target: 'https://example.com/' } },
  ])
    assert.throws(() => invocation(config))
})

test('binary example setup preserves NUL and non-UTF-8 bytes', () => {
  const read = 'packet.bin'
  const { flags, command } = invocation({ read, contents: [0, 255, 65] })
  assert.deepEqual(flags, ['--allow-read', read])
  assert.equal(
    command,
    "(set -C && printf '\\000\\377\\101' > packet.bin) &&\n" +
      'panda run example.panda --allow-read packet.bin',
  )
  for (const byte of [-1, 256, 0.5, '1'])
    assert.throws(() => invocation({ read, contents: [byte] }))
})

test('both editions publish only registered Panda programs and shell commands', () => {
  const examples = Object.values(loadExamples())
  const names = ['broken', 'negative_input', 'settings']
  const expected = [
    ...demos.map((n) => program('demos', n)),
    ...names.map((n) => program('guides', n)),
    ...examples.map((e) => e.source),
  ]
    .map((s) => s.trimEnd())
    .sort()
  const shell = [
    ...Object.values(commands).map((lines) => lines.join('\n')),
    ...examples
      .flatMap((e) => [e.command, e.request])
      .filter((s) => s && s !== 'panda run example.panda'),
  ].sort()
  const files = readdirSync('examples/guides')
    .filter((f) => f.endsWith('.panda'))
    .sort()
  assert.deepEqual(
    files,
    names.map((s) => s + '.panda'),
  )
  for (const locale of ['en', 'zh-Hans']) {
    const pages = ['docs', 'std'].flatMap((section) => {
      const root = 'dist/' + (locale === 'en' ? '' : 'zh-Hans/') + section
      return readdirSync(root, { recursive: true })
        .filter((file) => file.endsWith('index.md'))
        .map((f) => read(root + '/' + f))
    })
    const blocks = pages.flatMap((page) =>
      marked.lexer(page).filter((t) => t.type === 'code'),
    )
    const code = (lang) =>
      blocks
        .filter((t) => t.lang === lang)
        .map((t) => t.text)
        .sort()
    assert.deepEqual(code('panda'), expected, locale + ' Panda examples')
    assert.deepEqual(code('sh'), shell, locale + ' CLI examples')
    assert(code('json').includes(read('examples/guides/broken.json').trimEnd()))
    const homepage = read(
      locale === 'en' ? 'dist/index.html' : 'dist/zh-Hans/index.html',
    )
    assert(homepage.includes('v' + catalog.compiler))
    assert(!homepage.includes('{{version}}'))
    for (const name of ['hello', 'square', 'loop']) {
      const text = homepage
        .split('id="' + name + '"')[1]
        .split('<code>')[1]
        .split('</code>')[0]
      assert.equal(plain(text), program('demos', name).trimEnd())
    }
  }
  assert.deepEqual(
    readdirSync('public/demos').sort(),
    demos.map((n) => n + '.wasm'),
  )
  const summaries = JSON.parse(read('docs/symbols.json'))
  assert.deepEqual(
    Object.keys(summaries).sort(),
    catalog.symbols.map((s) => s.name).sort(),
  )
})

function plain(html) {
  return html
    .replace(/<[^>]+>/g, '')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&')
}
test('highlighting preserves program text and escapes HTML for the page CSP', () => {
  const programs = Object.values(loadExamples()).map((e) => e.source)
  const special = 'fn 测试() => "<script>🐼 & # \\"hi\\""</script> # note'
  for (const source of [...programs, special]) {
    const html = highlight(source)
    assert.equal(plain(html), source)
    assert.doesNotMatch(html, /<\/?script| style="/i)
  }
  assert.match(highlight('items.append!(2)'), /class="function">append!/)
  assert.match(highlight('let rows = 1 # rows'), /class="comment"># rows/)
})

test('editor hover must match the contract and source location, including byte overloads', () => {
  const symbol = catalog.symbols.find((s) => s.name === 'View.get')
  const range = {
    start: { line: 1, character: 5 },
    end: { line: 1, character: 8 },
  }
  const contents = {
    value:
      'View[Byte].get(index: Int) -> Option[Int]  [a byte reads as an Int from 0 through 255]',
  }
  verifyHover(symbol, range, { range, contents })
  assert.throws(
    () => verifyHover(symbol, range, { range: null, contents }),
    /hover range/,
  )
  for (const value of [
    contents.value.replace('Option[Int]', 'Option[Byte]'),
    contents.value + ' uses Console',
  ]) {
    assert.throws(
      () => verifyHover(symbol, range, { range, contents: { value } }),
      /hover contract differs/,
    )
  }
})

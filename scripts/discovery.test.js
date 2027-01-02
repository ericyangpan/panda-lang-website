import assert from 'node:assert/strict'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { writeDiscovery } from './discovery.js'

const read = (file) => readFileSync(file, 'utf8')
const json = (file) => JSON.parse(read(file))

test('discovery publishes exactly the preview and its canonical HTML routes', (t) => {
  const dist = mkdtempSync(join(tmpdir(), 'panda-discovery-'))
  t.after(() => rmSync(dist, { recursive: true, force: true }))
  const pages = [
    '/',
    '/docs/',
    '/docs/agents/',
    '/std/',
    '/zh-Hans/',
    '/zh-Hans/docs/',
    '/zh-Hans/std/',
  ]
  for (const page of [
    ...pages.toReversed(),
    '/v/0.24.0/docs/',
    '/next/',
    '/docs/text/',
    '/zh-Hans/docs/text/',
  ]) {
    mkdirSync(join(dist, page), { recursive: true })
    writeFileSync(join(dist, page, 'index.html'), '<html></html>')
  }
  writeFileSync(join(dist, '404.html'), 'Page not found')
  writeFileSync(join(dist, 'docs/index.md'), '# Docs')
  writeFileSync(
    join(dist, '_redirects'),
    '/docs/text/ /std/text/ 301\n/zh-Hans/docs/text/ /zh-Hans/std/text/ 301\n',
  )
  writeDiscovery(dist, '0.25.0')
  assert.deepEqual(json(join(dist, 'versions.json')), {
    format: 1,
    preview: '0.25.0',
    default: null,
    versions: [
      { version: '0.25.0', path: '/v/0.25.0/', status: 'preview', pages },
    ],
  })
})

test('the preview matches the compiler and both languages of the generated site', () => {
  const { compiler } = json('dist/capabilities.json')
  const index = json('dist/versions.json')
  assert.equal(index.format, 1)
  assert.equal(index.preview, compiler)
  assert.equal(index.default, null)
  const pages = [...read('dist/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((match) => new URL(match[1]).pathname)
    .filter((path) => !/^\/(?:next|v)\//.test(path))
    .sort()
  assert.deepEqual(
    index.versions.filter((entry) => entry.status === 'preview'),
    [{ version: compiler, path: `/v/${compiler}/`, status: 'preview', pages }],
  )
})

test('both agent entry points identify the workspace query and pinned lookups', () => {
  const base = 'https://dotpanda.dev'
  const { compiler } = json('dist/capabilities.json')
  const { lookup } = json('examples/guides/commands.json')
  for (const name of ['llms.txt', 'llms-full.txt']) {
    const intro = read('dist/' + name).split(/\n(?:## Getting started|---\n)/)[0]
    assert.ok(intro.startsWith('# Panda ' + compiler), name)
    assert.match(intro, /preview/)
    assert.match(intro, /workspace compiler/)
    assert.ok(intro.includes(lookup[0]), name)
    assert.ok(intro.includes(`](${base}/versions.json)`), name)
    for (const file of [
      'capabilities.json',
      'std/examples.json',
      'cookbook/examples.json',
      'llms.txt',
      'llms-full.txt',
    ]) {
      assert.ok(
        intro.includes(`](${base}/v/${compiler}/${file})`),
        name + ' ' + file,
      )
      assert.ok(!intro.includes(`](${base}/${file})`), name + ' ' + file)
    }
  }
})

test('the programming guide uses the checked example and explains diagnosis and verification', () => {
  const guide = read('dist/llms.txt')
  const { examples } = json('dist/std/examples.json')
  const sample = examples['Array.get']
  const commands = json('examples/guides/commands.json')
  assert.ok(guide.includes('```panda\n' + sample.source + '```'))
  assert.ok(guide.includes(sample.command))
  for (const line of sample.output.split('\n')) assert.ok(guide.includes('`' + line + '`'))
  const diagnosis = json('examples/guides/broken.json')
  for (const text of [diagnosis.code, diagnosis.kind, ...diagnosis.missingEffects,
    commands.lookup[0], ...commands.inspect, commands.editor[1], 'previewSources.compiler',
    'Panda.lock', 'stages', 'diagnostics'])
    assert.ok(guide.includes(text), text)
  assert.deepEqual([...guide.matchAll(/^## (\d+)\. /gm)].map(m => m[1]), ['1', '2', '3', '4', '5'])
})

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { versionChoices } from '../public/versions-ui.js'

const read = path => readFileSync('dist' + path, 'utf8')

test('tools, editor builds and copyable workflows are available in both languages', () => {
  const index = JSON.parse(read('/versions.json'))
  const commands = []
  for (const home of ['/', '/zh-Hans/']) {
    const path = home + 'tools/'
    const html = read(path + 'index.html')
    for (const section of ['', 'docs/', 'std/', 'cookbook/'])
      assert.ok(read(home + section + 'index.html').includes('href="' + path + '"'))
    assert.ok(JSON.parse(read(home + 'docs/search.json')).some(r => r.href === path))
    assert.ok(versionChoices(index, new URL('https://dotpanda.dev' + path))
      .some(entry => entry.href === '/next' + path))
    const md = read(path + 'index.md')
    assert.equal(read('/llms-full.txt').includes(md), home === '/')
    const snippets = [...html.matchAll(/<pre [^>]+><code>([^<]+)<\/code>/g)].map(m => m[1])
    commands.push(snippets)
    for (const cmd of ['npm run vsix', 'npm run jetbrains', 'npm run neovim', 'npm run zed',
      'panda init garden', 'panda check --json', 'panda verify --json', 'panda pkg fetch --locked']) {
      assert.ok(snippets.join('\n').split('\n').includes(cmd))
      assert.ok(md.includes(cmd))
    }
  }
  assert.deepEqual(commands[0], commands[1])
})

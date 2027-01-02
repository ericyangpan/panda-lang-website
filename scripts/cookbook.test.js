import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { marked } from 'marked'
import { loadCookbook } from './cookbook.js'
import { catalog, hosts, loadExamples } from './examples.js'
import { versionChoices } from '../public/versions-ui.js'

const read = (file) => readFileSync('dist' + file, 'utf8')
const base = 'https://dotpanda.dev'
const { groups, recipes } = loadCookbook()
const entries = Object.entries(recipes)

test('the Cookbook resolves one authoritative fixture per task', () => {
  assert(entries.length >= 100)
  const examples = loadExamples()
  for (const [id, { api, source, command, request, output, input }] of entries) {
    if (!api) continue
    const original = examples[api]
    assert.equal(source, original.source, id)
    assert.equal(output, original.output, id)
    assert.equal(command, original.command, id)
    assert.equal(request, original.request, id)
    assert.deepEqual(input, hosts[api] ?? {}, id)
  }
  const api = Object.values(recipes).find((task) => task.api).api
  delete examples[api]
  assert.throws(() => loadCookbook(examples), /references missing API/)
})

test('both languages publish the same program, shell commands and exact expectation', () => {
  for (const lang of ['en', 'zh-Hans']) {
    const root = (lang === 'zh-Hans' ? '/zh-Hans/' : '/') + 'cookbook/'
    const index = read(root + 'index.md')
    for (const [id, recipe] of entries) {
      assert(index.includes('[' + recipe.title[lang] + '](' + base + root + id + '/)'), id)
      const md = read(root + id + '/index.md')
      assert(md.includes(recipe.summary[lang]), id)
      const blocks = []
      marked.walkTokens(marked.lexer(md), (token) => {
        if (token.type === 'code') blocks.push([token.lang, token.text])
      })
      assert.deepEqual(blocks, [
        ['panda', recipe.source.slice(0, -1)],
        ['sh', recipe.command],
        ...(recipe.request ? [['sh', recipe.request]] : []),
        ['text', recipe.output],
      ], id)
    }
  }
})

test('versioned Cookbook data and links match the published edition', () => {
  for (const prefix of ['', '/next', '/v/' + catalog.compiler]) {
    const data = JSON.parse(read(prefix + '/cookbook/examples.json'))
    assert.equal(data.compiler, catalog.compiler)
    assert.equal(data.licenseUrl, base + prefix + '/LICENSE.txt')
    assert.deepEqual(data.categories, Object.fromEntries(groups.map((g) => [g.id, g.name])))
    assert.deepEqual(Object.keys(data.examples), Object.keys(recipes))
    for (const [id, task] of entries) {
      const path = '/cookbook/' + id + '/'
      assert.deepEqual(data.examples[id], {
        url: base + prefix + path,
        zhUrl: base + prefix + '/zh-Hans' + path,
        ...task,
      })
    }
  }
  const index = JSON.parse(read('/versions.json'))
  const first = '/zh-Hans/cookbook/' + entries[0][0] + '/'
  const choices = versionChoices(index, new URL(first, base))
  assert.equal(choices[0].href, '/next' + first)
})

import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { hosts, loadExamples, loadProgram } from './examples.js'

const root = 'examples/cookbook/'
const read = (name) => readFileSync(root + name, 'utf8')
const slug = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/

function translation(pair, id) {
  assert.deepEqual(Object.keys(pair).sort(), ['en', 'zh-Hans'], id)
  for (const text of Object.values(pair)) {
    assert.equal(typeof text, 'string', id)
    assert(text.trim() && !/[<>"\r\n]/.test(text), id)
  }
}

// Each entry either borrows the complete standard library fixture or owns
// one program and one expectation. Translations never carry executable data.
export function loadCookbook(examples = loadExamples()) {
  const groups = JSON.parse(read('index.json'))
  const files = new Set(['index.json'])
  const recipes = {}
  const sources = new Set()
  const categories = new Set()
  const existing = new Map(Object.entries(examples).map(([key, ex]) => [ex.source.trim(), key]))
  for (const group of groups) {
    assert.match(group.id, slug)
    assert(!categories.has(group.id) && group.tasks.length, group.id)
    categories.add(group.id)
    translation(group.name, group.id)
    for (const task of group.tasks) {
      const { id, title, summary, api } = task
      assert.match(id, slug)
      assert(!Object.hasOwn(recipes, id), 'Duplicate task ' + id)
      translation(title, id)
      translation(summary, id)
      const keys = ['id', 'title', 'summary']
      let example
      let input
      if (api !== undefined) {
        keys.push('api')
        assert(Object.hasOwn(examples, api), id + ' references missing API ' + api)
        input = hosts[api] ?? {}
        example = examples[api]
      } else {
        keys.push('see')
        assert(task.see?.trim(), 'Missing related reference for ' + id)
        if (task.input !== undefined) keys.push('input')
        input = task.input ?? {}
        const stem = id.replaceAll('-', '_')
        example = loadProgram('cookbook', stem, input, files)
        assert(!existing.has(example.source.trim()), id + ' must reference ' + existing.get(example.source.trim()))
      }
      assert.deepEqual(Object.keys(task).sort(), keys.sort(), 'Unexpected fields in ' + id)
      assert(!sources.has(example.source.trim()), 'Repeated program ' + id)
      sources.add(example.source.trim())
      recipes[id] = {
        category: group.id, title, summary, ...(api ? { api } : { see: task.see }),
        input, ...example,
      }
    }
  }
  assert.deepEqual(readdirSync(root).sort(), [...files].sort(), 'Unreferenced or missing Cookbook files')
  return { groups, recipes }
}

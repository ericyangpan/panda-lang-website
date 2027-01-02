import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { loadCookbook } from './cookbook.js'
import { catalog } from './examples.js'
import { runExample } from './verify-program.js'

const panda = process.env.PANDA || 'panda'
const published = JSON.parse(readFileSync('dist/cookbook/examples.json', 'utf8'))
const { recipes } = loadCookbook()
assert.equal(published.compiler, catalog.compiler)
assert.equal(execFileSync(panda, ['--version'], { encoding: 'utf8' }).trim(),
  'panda ' + published.compiler)
assert.deepEqual(Object.keys(published.examples), Object.keys(recipes))

const temp = mkdtempSync(join(tmpdir(), 'panda-cookbook-'))
const failures = []
try {
  for (const [id, { url, zhUrl, ...example }] of Object.entries(published.examples)) {
    const cwd = join(temp, id)
    mkdirSync(cwd)
    try {
      assert.deepEqual(example, recipes[id], id + ' published data')
      await runExample(id, example, example.input, cwd)
    } catch (error) {
      failures.push(new Error(id + ': ' + error.message))
    }
  }
  if (failures.length)
    throw new AggregateError(failures, failures.length + ' failed Cookbook tasks')
} finally {
  rmSync(temp, { recursive: true, force: true })
}
console.log('Verified check, lint and output for ' + Object.keys(recipes).length +
  ' Cookbook tasks with Panda ' + published.compiler)

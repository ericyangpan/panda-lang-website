import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { runExample } from './verify-program.js'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { catalog, hosts, loadExamples } from './examples.js'
import { verifyCalls } from './standard-calls.js'

const panda = process.env.PANDA || 'panda'

const data = JSON.parse(readFileSync('dist/std/examples.json', 'utf8'))
assert.equal(data.compiler, catalog.compiler)
assert.equal(
  execFileSync(panda, ['--version'], { encoding: 'utf8' }).trim(),
  'panda ' + data.compiler,
)
const files = loadExamples()
assert.deepEqual(Object.keys(data.examples).sort(), Object.keys(files).sort())
const temp = mkdtempSync(join(tmpdir(), 'panda-examples-'))
const failures = []
try {
  for (const [i, [name, example]] of Object.entries(data.examples).entries()) {
    const cwd = join(temp, String(i))
    mkdirSync(cwd)
    try {
      assert.equal(example.source, files[name].source, name + ' source')
      assert.equal(example.output, files[name].output, name + ' output')
      await runExample(name, example, hosts[name] ?? {}, cwd)
    } catch (error) {
      failures.push(new Error(name + ': ' + error.message))
    }
  }
  if (failures.length)
    throw new AggregateError(failures, failures.length + ' failed examples')
  verifyCalls(panda, data.examples, temp)
} finally {
  rmSync(temp, { recursive: true, force: true })
}
console.log(
  'Verified resolved calls, hover contracts and runtime results for ' +
    Object.keys(data.examples).length +
    ' examples with Panda ' +
    data.compiler,
)

import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { demos, program } from './examples.js'
import { execute } from '../public/runtime.js'

const panda = process.env.PANDA || 'panda'
const cases = JSON.parse(readFileSync('examples/demos/cases.json', 'utf8'))
const sync = process.argv.includes('--sync')
const cwd = mkdtempSync(join(tmpdir(), 'panda-wasm-'))
const modules = new Map()
try {
  for (const name of demos) {
    const file = name + '.panda'
    writeFileSync(join(cwd, file), program('demos', name))
    const run = (args, input = '') =>
      execFileSync(panda, args, {
        cwd,
        input,
        encoding: 'utf8',
        timeout: 10000,
      })
    run(['lint', file])
    run(['check', file])
    run(['build', file, '-o', name + '.wasm'])
    const bytes = readFileSync(join(cwd, name + '.wasm'))
    const path = 'public/demos/' + name + '.wasm'
    for (const [, input, output] of cases.filter((item) => item[0] === name)) {
      assert.equal(run(['run', file], input), output + '\n', file + ' CLI')
      assert.equal(await execute(bytes, input), output, file + ' browser host')
    }
    if (!sync)
      assert(
        bytes.equals(readFileSync(path)),
        path + ' is stale. Run panda verify-docs --sync.',
      )
    modules.set(path, bytes)
  }
  if (sync) for (const [path, bytes] of modules) writeFileSync(path, bytes)
  console.log(
    'Verified ' +
      modules.size +
      ' compiled WebAssembly modules and ' +
      cases.length +
      ' CLI/browser cases',
  )
} finally {
  rmSync(cwd, { recursive: true, force: true })
}

import assert from 'node:assert/strict'
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { verifyCalls } from './standard-calls.js'
import { loadExamples } from './examples.js'

const panda = process.env.PANDA || 'panda'
const cwd = mkdtempSync(join(tmpdir(), 'panda-doc-rejections-'))
const example = 'examples/std/array/length'
const file = (relative) => join(cwd, relative)
const replace = (relative, data, run) => {
  const original = readFileSync(file(relative))
  try {
    if (data === null) rmSync(file(relative))
    else writeFileSync(file(relative), data)
    run()
  } finally {
    writeFileSync(file(relative), original)
  }
}

function rejects(args, ...errors) {
  const result = spawnSync(process.execPath, args, {
    cwd,
    encoding: 'utf8',
    timeout: 30000,
    env: { ...process.env, PANDA: panda },
  })
  if (result.error) throw result.error
  assert.equal(result.status, 1, result.stderr)
  for (const error of errors) assert.match(result.stderr, error)
  return result.stdout
}

try {
  for (const path of [
    'examples',
    'public/capabilities.json',
    'public/demos',
    'dist/std/examples.json',
    'dist/cookbook/examples.json',
  ])
    cpSync(path, file(path), { recursive: true })
  const files = loadExamples()
  assert.throws(
    () => verifyCalls(panda, { 'Array.get': files['Array.length'] }, cwd),
    /Array.get \(found .*Array.length/,
  )
  const checkFiles = () => [
    '--input-type=module',
    '--eval',
    'import {loadExamples} from ' +
      JSON.stringify(new URL('./examples.js', import.meta.url).href) +
      ';loadExamples()',
  ]
  replace(example + '.panda', null, () =>
    rejects(checkFiles(), /ENOENT.*array\/length\.panda/),
  )
  const module = 'public/demos/first.wasm'
  replace(module, Buffer.from('stale'), () =>
    rejects([resolve('scripts/demos.js')], /first\.wasm is stale/),
  )
  const catalogFile = 'public/capabilities.json'
  const catalog = JSON.parse(readFileSync(file(catalogFile)))
  const verify = resolve('scripts/verify-docs.js')
  const sqrt = catalog.symbols.find((s) => s.name === 'std.math.sqrt')
  const signature = sqrt.signature
  sqrt.signature = 'obsolete'
  replace(catalogFile, JSON.stringify(catalog), () =>
    rejects([verify], /Review the changes/),
  )
  sqrt.signature = signature
  delete sqrt.forbids
  replace(catalogFile, JSON.stringify(catalog), () => {
    const diff = rejects([verify, '--diff'], /std\.math\.sqrt\.forbids/)
    assert.match(
      diff,
      /^~ std\.math\.sqrt\.forbids <missing> -> .*"HeapAlloc"/m,
    )
  })

  const cookbook = resolve('scripts/verify-cookbook.js')
  const tasks = JSON.parse(readFileSync(file('dist/cookbook/examples.json')))
  const expected = 'examples/cookbook/factorial.stdout'
  tasks.examples.factorial.output = '721'
  replace('dist/cookbook/examples.json', JSON.stringify(tasks), () =>
    replace(expected, '721\n', () => rejects([cookbook], /factorial output/)),
  )
  const duplicate = readFileSync(file('examples/std/array/length.panda'))
  replace('examples/cookbook/factorial.panda', duplicate, () =>
    rejects([cookbook], /must reference Array.length/),
  )

  const published = JSON.parse(readFileSync(file('dist/std/examples.json')))
  const wrong = files['Array.length'].output + ' (wrong)'
  published.examples['Array.length'].output = wrong
  writeFileSync(file(example + '.stdout'), wrong + '\n')
  const broken = files['Array.get'].source.replace(
    '.value_or(',
    '.missing_value_or(',
  )
  published.examples['Array.get'].source = broken
  writeFileSync(file('examples/std/array/get.panda'), broken)
  writeFileSync(file('dist/std/examples.json'), JSON.stringify(published))
  rejects(
    [resolve('scripts/verify-examples.js')],
    /Array\.length output/,
    /Array\.get: /,
    /example\.panda:\d+:\d+: error: unknown method 'Option\[String\]\.missing_value_or'/,
  )
  console.log(
    'Rejected duplicate Cookbook source, a wrong Cookbook result, a wrong API, missing source, stale Wasm, changed signature, missing contract, unknown method and wrong runtime expectation',
  )
} finally {
  rmSync(cwd, { recursive: true, force: true })
}

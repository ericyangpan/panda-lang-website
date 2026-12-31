import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { delimiter, join, resolve } from 'node:path'
import { changes } from './changes.js'
import { evidence } from './verification.js'

const mode = process.argv[2]
assert(
  [undefined, '--sync', '--diff'].includes(mode) && process.argv.length <= 3,
  'Expected --sync or --diff',
)
const sync = mode === '--sync'
const panda = process.env.PANDA || 'panda'
const tooling = resolve(process.env.PANDA_TOOLING || '../panda-lang-tooling')
const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const save = (path, data) =>
  writeFileSync(path, JSON.stringify(data, null, 2) + '\n')
const catalogFile = 'public/capabilities.json'
const actual = JSON.parse(
  execFileSync(panda, ['capabilities', '--json'], {
    encoding: 'utf8',
    timeout: 10000,
  }),
)
assert(
  actual.ok && actual.filter === null && actual.symbols.length > 0,
  'Expected the full compiler catalog',
)
const diff = changes(read(catalogFile), actual)
console.log(
  'Panda ' +
    actual.compiler +
    ' · ' +
    actual.symbols.length +
    ' symbols · ' +
    diff.length +
    ' changes',
)
for (const line of diff) console.log(line)
if (mode === '--diff') process.exit(diff.length ? 1 : 0)
assert(
  actual.language,
  'Expected a compiler with language metadata. The 0.19.0 compiler predates this workflow.',
)
if (diff.length && !sync)
  throw Error('Review the changes and run panda verify-docs --sync.')
assert(
  existsSync(join(tooling, 'package.json')) &&
    read(join(tooling, 'package.json')).name === 'panda-lang-tooling',
  'Set PANDA_TOOLING to the trusted panda-lang-tooling checkout.',
)

const run = (cwd, ...args) =>
  execFileSync(process.execPath, args, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, PANDA: panda },
  })
const tools = (...args) => run(tooling, ...args)
const site = (...args) => run('.', ...args)
if (sync) {
  tools('scripts/grammar.mjs', '--write')
  tools('tree-sitter-panda/scripts/builtins.mjs')
}
const sourceRoots =
  process.env.PANDA_SOURCES?.split(delimiter).filter(Boolean) || []
tools('scripts/verify.mjs', resolve('examples'), ...sourceRoots)
const grammar = 'vendor/panda.tmLanguage.json'
const generated = readFileSync(join(tooling, 'grammars/panda.tmLanguage.json'))
if (sync) {
  save(catalogFile, actual)
  writeFileSync(grammar, generated)
}
assert(
  generated.equals(readFileSync(grammar)),
  'Vendored TextMate grammar is stale. Run panda verify-docs --sync.',
)
site('scripts/demos.js', ...(sync ? ['--sync'] : []))
site('scripts/build.js')
site('scripts/verify-examples.js')
site('scripts/verify-guides.js')
site('scripts/verify-rejections.js')
site(
  '--test',
  'scripts/demos.test.js',
  'scripts/docs.test.js',
  'scripts/workflow.test.js',
)

const record = evidence()
if (sync) save('verification.json', record)
assert.deepEqual(
  read('verification.json'),
  record,
  'Verification inputs changed. Run panda verify-docs --sync to record a successful check.',
)
console.log(
  'Verified both languages, editor grammar, demos and API examples with Panda ' +
    actual.compiler,
)

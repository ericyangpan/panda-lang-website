import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { delimiter, join, resolve } from 'node:path'
import { changes, verifyCatalog } from './changes.js'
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
let actual
try {
  const previous = read(catalogFile)
  actual = JSON.parse(
    execFileSync(panda, ['capabilities', '--json'], {
      encoding: 'utf8',
      timeout: 10000,
    }),
  )
  const diff = changes(previous, actual)
  const count = diff.length + (diff.length === 1 ? ' change' : ' changes')
  const summary =
    'Panda ' + actual.compiler + ' · ' + actual.symbols.length + ' symbols · ' + count
  // A long piped report must reach the reader before --diff exits.
  await new Promise((done) =>
    process.stdout.write([summary, ...diff].join('\n') + '\n', done),
  )
  verifyCatalog(previous, catalogFile)
  verifyCatalog(actual, 'panda capabilities --json')
  if (mode === '--diff') process.exit(diff.length ? 1 : 0)
  if (diff.length && !sync)
    throw Error('Review the changes and run panda verify-docs --sync.')
} catch (error) {
  console.error('Compiler catalog: ' + error.message)
  process.exit(1)
}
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
site('scripts/verify-cookbook.js')
site('scripts/verify-guides.js')
site('scripts/verify-rejections.js')
site(
  '--test',
  'scripts/archives.test.js',
  'scripts/changes.test.js',
  'scripts/cookbook.test.js',
  'scripts/discovery.test.js',
  'scripts/editions.test.js',
  'scripts/demos.test.js',
  'scripts/deploy.test.js',
  'scripts/docs.test.js',
  'scripts/versions-ui.test.js',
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
  'Verified both languages, editor grammar, demos, API examples and Cookbook with Panda ' +
    actual.compiler,
)

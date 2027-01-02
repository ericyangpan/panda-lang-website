import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { loadCookbook } from './cookbook.js'
import { demos, loadExamples, program } from './examples.js'

const json = path => JSON.parse(readFileSync(path, 'utf8'))
const digest = data => createHash('sha256').update(data).digest('hex')
const file = 'release/macos/compatibility.json'
const { sha256, version } = json('release/macos/release.json')

// Cookbook entries can share a program with the standard library.
function sources() {
  const examples = loadExamples()
  const texts = entries => Object.fromEntries(
    Object.keys(entries).sort().map(key => [key, entries[key].source]))
  return {
    sourceOnlyDemos: Object.fromEntries(demos.map(id => [id, program('demos', id)])),
    sourceOnlyExamples: texts(examples),
    sourceOnlyTasks: texts(loadCookbook(examples).recipes),
  }
}

function identity(input) {
  return { version, sha256, programsSha256: digest(JSON.stringify(input)) }
}

export function checkCompatibility(record = json(file), input = sources()) {
  for (const [key, value] of Object.entries(identity(input)))
    assert.equal(record[key], value, 'Refresh Mac compatibility for changed installer or example sources')
  for (const [key, programs] of Object.entries(input)) {
    const ids = record[key]
    assert(Array.isArray(ids) && ids.every(id => Object.hasOwn(programs, id)), key)
    assert.deepEqual(ids, [...new Set(ids)].sort(), key)
  }
  return record
}

function measure(pkg) {
  assert.equal(digest(readFileSync(pkg)), sha256, 'Use the exact package in release/macos/release.json')
  const input = sources()
  const result = identity(input)
  const cwd = mkdtempSync(join(tmpdir(), 'panda-mac-'))
  try {
    const root = join(cwd, 'unpacked')
    execFileSync('pkgutil', ['--expand-full', pkg, root])
    const cli = join(root, 'dev.dotpanda.kit.pkg/Payload/bin/panda')
    assert.equal(execFileSync(cli, ['--version'], { encoding: 'utf8' }).trim(), 'panda ' + version)
    const rejected = new Map()
    for (const [key, programs] of Object.entries(input)) {
      result[key] = []
      for (const [id, source] of Object.entries(programs)) {
        if (!rejected.has(source)) {
          writeFileSync(join(cwd, 'example.panda'), source)
          const run = spawnSync(cli, ['check', 'example.panda', '--json'],
            { cwd, encoding: 'utf8', timeout: 10000 })
          if (run.error) throw run.error
          const { ok, diagnostics } = JSON.parse(run.stdout)
          assert((run.status === 0 && ok === true && diagnostics.length === 0) ||
            (run.status === 1 && ok === false && diagnostics.length > 0), id)
          rejected.set(source, !ok)
        }
        if (rejected.get(source)) result[key].push(id)
      }
    }
    return checkCompatibility(result, input)
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
}

if (import.meta.main) {
  const [pkg, flag, ...rest] = process.argv.slice(2)
  assert(pkg && (!flag || flag === '--write') && !rest.length,
    'Usage: node scripts/installer-compatibility.js package.pkg [--write]')
  const result = measure(pkg)
  if (flag) writeFileSync(file, JSON.stringify(result, null, 2) + '\n')
  else assert.deepEqual(json(file), result)
  console.log('Verified compiler checks against the macOS package for Panda ' + version)
}

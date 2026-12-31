import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  appendFileSync,
  copyFileSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { program, guideFiles } from './examples.js'

const commands = JSON.parse(
  readFileSync('examples/guides/commands.json', 'utf8'),
)
const panda = process.env.PANDA || 'panda'
const temp = mkdtempSync(join(tmpdir(), 'panda-guides-'))
const options = { cwd: temp, encoding: 'utf8', timeout: 60000 }
const run = (...args) => execFileSync(panda, args, options)
const groups = new Set()

// Use the exact argument lists shown in the guides without invoking a shell.
function group(name) {
  groups.add(name)
  for (const line of commands[name]) {
    if (line === 'cd garden') {
      options.cwd = join(temp, 'garden')
      continue
    }
    const [cmd, ...args] = line.split(' ')
    assert.equal(cmd, 'panda')
    assert(
      [
        'init',
        'build',
        'capabilities',
        'inspect',
        'verify',
        'test',
        'check',
        'fmt',
        'fix',
        'run',
      ].includes(args[0]),
    )
    const stdout = run(...args)
    if (args[0] === 'run') assert.equal(stdout, '144\n')
    if (args.includes('--json')) {
      const report = JSON.parse(stdout)
      assert(report.ok && report.checked !== false, line)
      if (args[0] === 'test')
        assert(
          report.tests.some(
            (t) => t.name.endsWith('.test_negative_input') && t.passed,
          ),
          line,
        )
      if (args[0] === 'capabilities')
        assert.equal(report.symbols[0].name, args[1])
    }
  }
}

try {
  group('lookup')
  copyFileSync('examples/guides/broken.panda', join(temp, guideFiles.broken))
  const invalid = spawnSync(
    panda,
    ['check', guideFiles.broken, '--json'],
    options,
  )
  assert.equal(invalid.status, 1)
  const report = JSON.parse(invalid.stdout)
  assert.equal(report.ok, false)
  assert.equal(report.diagnostics.length, 1)
  const expected = JSON.parse(
    readFileSync('examples/guides/broken.json', 'utf8'),
  )
  for (const [key, value] of Object.entries(expected))
    assert.deepEqual(report.diagnostics[0][key], value, key)

  run('init', 'codec')
  options.cwd = join(temp, 'codec')
  copyFileSync(
    'examples/guides/settings.panda',
    join(options.cwd, guideFiles.settings),
  )
  run('lint')
  run('check')
  assert.equal(
    run('run', '--locked'),
    readFileSync('examples/guides/settings.stdout', 'utf8'),
  )

  options.cwd = temp
  group('create')
  group('build')
  assert.equal(
    execFileSync(
      join(options.cwd, process.platform === 'win32' ? 'garden.exe' : 'garden'),
      [],
      options,
    ),
    '144\n',
  )
  assert.deepEqual(
    [...readFileSync(join(options.cwd, 'garden.wasm')).subarray(0, 4)],
    [0, 97, 115, 109],
  )
  appendFileSync(
    join(options.cwd, guideFiles.negative_input),
    '\n' + program('guides', 'negative_input'),
  )
  group('test')
  group('inspect')
  group('editor')
  run('init', '../garden_lib', '--lib')
  run('pkg', 'add', 'garden_lib', '--path', '../garden_lib')
  run('pkg', 'fetch', '--locked')
  run('pkg', 'lock')
  assert(JSON.parse(run('doc', '--json')).ok)
  assert.deepEqual([...groups].sort(), Object.keys(commands).sort())
  console.log(
    'Verified guide projects, native and Wasm builds, JSON round trip, E0501 and ' +
      groups.size +
      ' command groups',
  )
} finally {
  rmSync(temp, { recursive: true, force: true })
}

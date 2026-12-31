import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createInterface } from 'node:readline'
import { join } from 'node:path'

async function serve(example, panda, cwd) {
  const args = example.command
    .replace('127.0.0.1:8080', '127.0.0.1:0')
    .split(' ')
    .slice(1)
  const server = spawn(panda, args, {
    cwd,
    timeout: 10000,
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const closed = once(server, 'close')
  try {
    const lines = createInterface({ input: server.stdout })
    const { value } = await lines[Symbol.asyncIterator]().next()
    const port = value?.match(/^Listening on http:\/\/127\.0\.0\.1:(\d+)$/)?.[1]
    assert.ok(port, 'Expected a loopback listener')
    const request = example.request
      .replaceAll("'", '')
      .replace('127.0.0.1:8080', '127.0.0.1:' + port)
    const [, , ...params] = request.split(' ')
    const url = new URL(params.pop())
    assert.equal(url.origin, 'http://127.0.0.1:' + port)
    const response = await fetch(url, {
      method: params[0] === '--data' ? 'POST' : 'GET',
      body: params[1],
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    })
    assert.equal(response.status, 200)
    assert.equal(await response.text(), example.output)
    assert.equal((await closed)[0], 0)
  } finally {
    server.kill()
  }
}

async function verify(name, example, panda, cwd) {
  if (name.startsWith('std.http.')) return serve(example, panda, cwd)

  const options = { cwd, encoding: 'utf8', timeout: 10000, input: '' }
  if (name === 'read_stdin') options.input = 'red\nblue'
  if (name === 'std.io.read_line') options.input = 'red\nblue\n'
  if (name === 'std.env.value') options.env = { ...process.env, REGION: 'east' }
  if (name === 'std.fs.read') writeFileSync(join(cwd, 'note.txt'), 'Panda')
  if (name === 'std.fs.size') writeFileSync(join(cwd, 'icon.txt'), '🐼')
  if (name === 'std.fs.list') {
    mkdirSync(join(cwd, 'data'))
    for (const file of ['b.txt', 'a.txt'])
      writeFileSync(join(cwd, 'data', file), '')
  }
  const invocation = example.command.match(/panda (run example\.panda.*)$/)
  assert.ok(invocation, name)
  const args = invocation[1].split(' ')
  const output = execFileSync(panda, args, options)
  assert.equal(output.replace(/\n$/, ''), example.output, name)
  if (name === 'std.fs.create')
    assert.equal(readFileSync(join(cwd, 'note.txt'), 'utf8'), 'Panda')
}

const panda = process.env.PANDA || 'panda'
const data = JSON.parse(readFileSync('dist/std/examples.json', 'utf8'))
assert.equal(
  execFileSync(panda, ['--version'], { encoding: 'utf8' }).trim(),
  'panda ' + data.compiler,
)
for (const [name, example] of Object.entries(data.examples)) {
  const cwd = mkdtempSync(join(tmpdir(), 'panda-example-'))
  try {
    writeFileSync(join(cwd, 'example.panda'), example.source)
    for (const action of ['lint', 'check'])
      execFileSync(panda, [action, 'example.panda'], {
        cwd,
        stdio: 'inherit',
        timeout: 10000,
      })
    await verify(name, example, panda, cwd)
  } catch (cause) {
    throw Error('Failed example for ' + name, { cause })
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
}
console.log(
  'Verified ' +
    Object.keys(data.examples).length +
    ' examples with Panda ' +
    data.compiler,
)

import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { invocation } from './examples.js'

const panda = process.env.PANDA || 'panda'

async function serve(example, { target, body, contentType }, cwd) {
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
    const origin = value?.match(
      /^Listening on (http:\/\/127\.0\.0\.1:\d+)$/,
    )?.[1]
    assert(origin, 'Expected a loopback listener')
    const response = await fetch(origin + target, {
      method: body === undefined ? 'GET' : 'POST',
      body,
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    })
    assert.equal(response.status, 200)
    if (contentType) assert.equal(response.headers.get('content-type')?.split(';')[0], contentType)
    assert.equal(await response.text(), example.output)
    assert.equal((await closed)[0], 0)
  } finally {
    server.kill()
  }
}

export async function runExample(name, example, input, cwd) {
  const { flags, command, request } = invocation(input)
  assert.equal(example.command, command)
  assert.equal(example.request, request)
  writeFileSync(join(cwd, 'example.panda'), example.source)
  const options = {
    cwd,
    encoding: 'utf8',
    timeout: 10000,
    input: input.stdin ?? '',
  }
  // Check reports source locations for errors that block semantic lint.
  for (const action of ['check', 'lint'])
    execFileSync(panda, [action, 'example.panda'], options)
  if (input.http) return serve(example, input.http, cwd)
  if (input.region) options.env = { ...process.env, REGION: input.region }
  if (input.read) {
    const data = Array.isArray(input.contents)
      ? Buffer.from(input.contents)
      : input.contents
    writeFileSync(join(cwd, input.read), data)
  }
  if (input.list) {
    mkdirSync(join(cwd, input.list))
    for (const file of input.files)
      writeFileSync(join(cwd, input.list, file), '')
  }
  const output = execFileSync(
    panda,
    ['run', 'example.panda', ...flags],
    options,
  )
  assert.equal(output, example.output + '\n', name + ' output')
  if (input.create)
    assert.equal(readFileSync(join(cwd, input.create), 'utf8'), input.contents)
}

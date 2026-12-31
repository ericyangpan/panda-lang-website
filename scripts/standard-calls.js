import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'

function frame(method, params, id) {
  const body = JSON.stringify({ jsonrpc: '2.0', id, method, params })
  return 'Content-Length: ' + Buffer.byteLength(body) + '\r\n\r\n' + body
}

function responses(buffer) {
  const results = new Map()
  let offset = 0
  while (offset < buffer.length) {
    const end = buffer.indexOf('\r\n\r\n', offset)
    assert(end >= offset, 'Missing language server response header')
    const size = Number(
      /Content-Length: (\d+)/i.exec(buffer.toString('ascii', offset, end))?.[1],
    )
    offset = end + 4
    assert(
      size > 0 && size <= buffer.length - offset,
      'Incomplete LSP response',
    )
    const reply = JSON.parse(buffer.toString('utf8', offset, offset + size))
    assert(!reply.error, JSON.stringify(reply.error))
    if (reply.id !== undefined) results.set(reply.id, reply.result)
    offset += size
  }
  return results
}

// Static identity is a separate check from running the program. A correct
// output by itself cannot distinguish Map.get from Array.get or a dead string.
export function verifyCalls(panda, examples, cwd) {
  const uri = pathToFileURL(join(cwd, 'example.panda')).href
  const input = [
    frame('initialize', { capabilities: {} }, 0),
    frame('initialized', {}),
  ]
  const entries = Object.entries(examples)
  for (const [i, [, example]] of entries.entries()) {
    input.push(
      frame('textDocument/didOpen', {
        textDocument: {
          uri,
          languageId: 'panda',
          version: i + 1,
          text: example.source,
        },
      }),
      frame('panda/standardCalls', { textDocument: { uri } }, i + 1),
      frame('textDocument/didClose', { textDocument: { uri } }),
    )
  }
  input.push(frame('shutdown', null, entries.length + 1), frame('exit', null))
  const results = responses(
    execFileSync(panda, ['lsp', '--stdio'], {
      cwd,
      input: input.join(''),
      maxBuffer: 16 * 1024 * 1024,
      timeout: 60000,
    }),
  )
  assert.equal(
    results.get(0)?.capabilities?.experimental?.pandaStandardCallsProvider,
    true,
    'Compiler must support panda/standardCalls',
  )
  const missing = entries.flatMap(([name, example], i) => {
    const calls = results.get(i + 1)
    const match = calls?.find((c) => c.name === name)
    if (!match)
      return [
        name +
          ' (found ' +
          (calls?.map((c) => c.name).join(', ') || 'no calls') +
          ')',
      ]
    const { start, end } = match.range
    assert.equal(start.line, end.line, name)
    assert.equal(
      example.source
        .split('\n')
        [start.line].slice(start.character, end.character),
      name.split('.').at(-1),
      name,
    )
    return []
  })
  assert.equal(
    missing.length,
    0,
    'Missing resolved standard calls:\n' + missing.join('\n'),
  )
}

import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { catalog } from './examples.js'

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

function query(panda, entries, cwd, method, params) {
  const uri = pathToFileURL(join(cwd, 'example.panda')).href
  const input = [
    frame('initialize', { capabilities: {} }, 0),
    frame('initialized', {}),
  ]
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
      frame(method, { textDocument: { uri }, ...params?.(i) }, i + 1),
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
  assert(
    results.get(0)?.capabilities?.hoverProvider,
    'Compiler must support hover',
  )
  return results
}

// Check the contract an editor would present, including specialized forms
// such as Buffer[Byte].set!, whose value parameter is an Int.
export function verifyHover(symbol, range, hover) {
  assert.deepEqual(hover?.range, range, symbol.name + ' hover range')
  const signature = (form) => {
    let text = (form.receiver ? form.receiver + '.' : '') + form.signature
    for (const key of ['fails', 'uses', 'forbids']) {
      const items = form[key] ?? symbol[key]
      if (items.length) text += ' ' + key + ' ' + items.join(', ')
    }
    if (form.constraints.length)
      text += '  [' + form.constraints.join(', ') + ']'
    return text
  }
  const forms = [symbol, ...(symbol.additionalForms || [])].map(signature)
  const lines = hover.contents.value.split('\n')
  assert(
    forms.some((form) => lines.includes(form)),
    symbol.name +
      ' hover contract differs from the catalog: ' +
      hover.contents.value,
  )
}

// Static identity is a separate check from running the program. A correct
// output by itself cannot distinguish Map.get from Array.get or a dead string.
export function verifyCalls(panda, examples, cwd) {
  const entries = Object.entries(examples)
  const results = query(panda, entries, cwd, 'panda/standardCalls')
  const ranges = []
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
    ranges.push(match.range)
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

  const hovers = query(panda, entries, cwd, 'textDocument/hover', (i) => ({
    position: ranges[i].start,
  }))
  const symbols = new Map(catalog.symbols.map((s) => [s.name, s]))
  for (const [i, [name]] of entries.entries())
    verifyHover(symbols.get(name), ranges[i], hovers.get(i + 1))
}

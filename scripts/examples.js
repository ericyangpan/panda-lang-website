import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { sep } from 'node:path'

const read = (file) => readFileSync(file, 'utf8')
export const catalog = JSON.parse(read('public/capabilities.json'))
export const hosts = JSON.parse(read('examples/host.json'))
export const demos = readdirSync('examples/demos')
  .filter((f) => f.endsWith('.panda'))
  .map((f) => f.slice(0, -6))
  .sort()
export const program = (group, name) =>
  read('examples/' + group + '/' + name + '.panda')
export const guideFiles = {
  broken: 'broken.panda',
  settings: 'src/main.panda',
  negative_input: 'src/math/square.panda',
}
export const defaultCommand = 'panda run example.panda'

function stem(name) {
  const path = name.includes('.')
    ? name.replace(/^std\./, '')
    : 'prelude.' + name
  assert.match(path, /^[a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*)+[?!]?$/)
  return path
    .toLowerCase()
    .replaceAll('.', '/')
    .replace('!', '_mut')
    .replace('?', '_predicate')
}

const quote = (value) => "'" + value.replaceAll("'", "'\\''") + "'"

// The same fixtures produce the displayed shell command and the arguments
// passed to execFile. Verification never evaluates shell text from the docs.
export function invocation(input = {}) {
  const {
    http,
    stdin,
    region,
    read,
    create,
    contents,
    list,
    files,
    mock,
    clock,
    args,
  } = input
  for (const path of [read, create, list, ...(files || [])]) {
    if (path !== undefined) assert.match(path, /^[a-z][a-z0-9_.-]*$/)
  }
  if (http) {
    assert.match(http.target, /^\/[a-zA-Z0-9/?=&._-]*$/)
    const request =
      'curl -fsS ' +
      (http.body !== undefined ? '--data ' + quote(http.body) + ' ' : '') +
      quote('http://127.0.0.1:8080' + http.target)
    return {
      command:
        'panda serve example.panda --listen 127.0.0.1:8080 --max-requests 1',
      request,
    }
  }
  const flags = []
  let setup = ''
  if (read) {
    const binary = Array.isArray(contents)
    if (binary)
      assert(contents.every((b) => Number.isInteger(b) && b >= 0 && b <= 255))
    const data = binary
      ? quote(contents.map((b) => '\\' + b.toString(8).padStart(3, '0')).join(''))
      : "'%s' " + quote(contents)
    setup = '(set -C && printf ' + data + ' > ' + read + ') &&\n'
    flags.push('--allow-read', read)
  }
  if (create) flags.push('--allow-create', create)
  if (list) {
    setup =
      'mkdir ' +
      list +
      ' && touch ' +
      files.map((f) => list + '/' + f).join(' ') +
      ' &&\n'
    flags.push('--allow-list', list)
  }
  if (stdin !== undefined)
    setup +=
      "printf '%b' " +
      quote(stdin.replaceAll('\\', '\\\\').replaceAll('\n', '\\n')) +
      ' | '
  if (region) {
    setup += 'REGION=' + quote(region) + ' '
    flags.push('--allow-env', 'REGION')
  }
  if (mock) flags.push('--mock-network', mock)
  if (clock) flags.push('--allow-clock')
  if (args) flags.push('--', ...args)
  const format = (s) => (/^[A-Za-z0-9._-]+$/.test(s) ? s : quote(s))
  return {
    flags,
    command: setup + [defaultCommand, ...flags.map(format)].join(' '),
  }
}

export function loadProgram(group, path, input, files) {
  const { command, request } = invocation(input)
  const expected = path + (request ? '.body' : '.stdout')
  assert(!files.has(expected), 'Ambiguous example path ' + path)
  files.add(path + '.panda')
  files.add(expected)
  const source = program(group, path)
  const raw = read('examples/' + group + '/' + expected)
  assert(source.endsWith('\n'), path + ' needs a final newline')
  if (!request)
    assert(raw.endsWith('\n'), expected + ' needs a final newline')
  return {
    source,
    output: request ? raw : raw.slice(0, -1),
    command,
    ...(request ? { request } : {}),
  }
}

export function loadExamples(symbols = catalog.symbols) {
  const files = new Set()
  const examples = {}
  for (const { kind, name } of symbols) {
    if (kind !== 'function') continue
    const path = stem(name)
    examples[name] = loadProgram('std', path, hosts[name], files)
  }
  for (const name of Object.keys(hosts))
    assert(Object.hasOwn(examples, name), 'Unused fixture ' + name)
  const actual = readdirSync('examples/std', {
    recursive: true,
    withFileTypes: true,
  })
    .filter((f) => !f.isDirectory())
    .map((f) =>
      (f.parentPath + '/' + f.name)
        .split(sep)
        .join('/')
        .slice('examples/std/'.length),
    )
  assert.deepEqual(
    actual.sort(),
    [...files].sort(),
    'Unexpected or missing standard library files',
  )
  return examples
}

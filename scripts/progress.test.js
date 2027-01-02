import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import worker from '../worker.js'
import { inventory, percent, trendSeries, trendDelta } from '../public/progress-metrics.js'

const request = (path, method = 'GET') => new Request('https://dotpanda.dev' + path, { method })

test('development pages are discoverable from both languages and editions', () => {
  const read = path => readFileSync('dist' + path, 'utf8')
  const index = JSON.parse(read('/versions.json'))
  for (const home of ['/', '/zh-Hans/']) {
    const path = home + 'progress/'
    assert.ok(index.versions[0].pages.includes(path))
    for (const prefix of ['', '/next', '/v/' + index.preview]) {
      assert.ok(read(prefix + home + 'index.html').includes('href="' + prefix + path + '"'))
      assert.ok(read(prefix + path + 'index.html').includes('src="' + prefix + '/progress.js"'))
    }
  }
})

test('only the dashboard URL reads the public report and never forwards request input', async t => {
  const data = { format: 1, sha: 'a'.repeat(40) }
  const get = t.mock.method(globalThis, 'fetch', async url => {
    assert.match(url, /^https:\/\/raw\.githubusercontent\.com\/panda-prime\/panda\/progress-data\/progress\.json\?minute=\d+$/)
    return Response.json(data)
  })
  const env = { ASSETS: { fetch: () => new Response('missing', { status: 404 }) } }
  assert.equal((await worker.fetch(request('/other'), env)).status, 404)
  assert.equal((await worker.fetch(request('/api/progress', 'POST'), env)).status, 405)
  assert.equal(get.mock.callCount(), 0)
  const res = await worker.fetch(request('/api/progress?ref=other'), env)
  assert.deepEqual(await res.json(), data)
  assert.equal(get.mock.callCount(), 1)
  assert.equal(await (await worker.fetch(request('/api/progress', 'HEAD'), env)).text(), '')
})

test('an invalid or missing report never produces a successful response', async t => {
  const get = t.mock.method(globalThis, 'fetch', async () => Response.json({ format: 1 }))
  const check = async () => {
    const result = await worker.fetch(request('/api/progress'))
    assert.equal(result.status, 503)
    assert.equal(result.headers.get('cache-control'), 'no-store')
  }
  await check()
  get.mock.mockImplementation(async () => new Response(null, { status: 404 }))
  await check()
})

test('coverage preserves empty denominators and distinguishes partial coverage', () => {
  assert.equal(percent({ hit: 0, total: 0 }), '—')
  assert.equal(percent({ hit: 0, total: 1 }), '0.0%')
  assert.equal(percent({ hit: 2, total: 3 }), '66.7%')
  assert.equal(percent({ hit: 9999, total: 10000 }), '>99.9%')
  assert.equal(percent({ hit: 9, total: 9 }), '100%')
})

test('module inventory separates methods, global functions and alternate forms', () => {
  const data = inventory([
    { name: 'std.json.DecodeError.path', kind: 'function', receiver: 'DecodeError' },
    { name: 'std.json.decode', kind: 'function', signatures: ['decode()', 'decode(x)'] },
    { name: 'std.json.DecodeError', kind: 'type' },
    { name: 'Array', kind: 'type' }, { name: 'print', kind: 'function' },
    { name: 'Array.view', kind: 'function', receiver: 'Array[T]' },
    { name: 'Console', kind: 'effect' }, { name: 'HeapAlloc', kind: 'cost' },
  ])
  assert.deepEqual(data.names, ['std.json'])
  assert.equal(data.global, 1)
  assert.deepEqual(data.totals, { fn: 2, method: 2, type: 2, effect: 1, cost: 1 })
  assert.deepEqual(data.modules.get('std.json'), { fn: 1, method: 1, type: 1 })
})

test('version trends keep gaps and compute adjacent differences in percentage points', () => {
  const rows = [null, 0, 51, null, 75].map(hit => ({
    coverage: { rust: { lines: { hit, total: hit == null ? 0 : 80 } } },
  }))
  const [lines, functions] = trendSeries(rows, 'rust', 'all')
  assert.deepEqual(lines.values, [null, 0, 63.75, null, 93.75])
  assert.equal(trendDelta(lines, 2), 63.8)
  assert.equal(trendDelta(lines, 4), null)
  assert.equal(trendDelta(functions, 1), null)
  assert.deepEqual(trendSeries(rows, 'std', 'std')[0].values, rows.map(() => null))
})

test('API trends distinguish built-ins, standard methods, and older catalogs', () => {
  const api = { modules: 2, methods: 6, stdMethods: 2, globals: 1, functions: 8, types: 7, stdTypes: 3 }
  const rows = [{}, { api: { ...api, methods: null, stdMethods: null } }, { api }]
  const get = (group, key) => trendSeries(rows, 'packages', group).find(s => s.key === key)
  assert.deepEqual(get('all', 'callables').values, [null, 9, 15])
  assert.deepEqual(get('std', 'stdCalls').values, [null, 8, 10])
  assert.deepEqual(get('builtin', 'builtinMethods').values, [null, null, 4])
  assert.deepEqual(get('builtin', 'builtinTypes').values, [null, 4, 4])
  assert.equal(trendDelta(get('std', 'stdCalls'), 2), 2)
})

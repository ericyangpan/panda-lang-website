import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import worker from '../worker.js'

const request = (path, method = 'GET') => new Request('https://dotpanda.dev' + path, { method })

test('development pages are discoverable from both languages and editions', () => {
  const read = path => readFileSync('dist' + path, 'utf8')
  const index = JSON.parse(read('/versions.json'))
  for (const home of ['/', '/zh/']) {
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

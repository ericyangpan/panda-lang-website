import assert from 'node:assert/strict'
import { test } from 'node:test'
import redirect from './index.js'

test('the old host redirects to the same path and query on the new HTTPS origin', () => {
  for (const path of ['/', '/zh/docs/', '/v/0.24.0/llms.txt?ref=a%2Fb&ref=b', '//example.org/path']) {
    const response = redirect.fetch(new Request('http://panda.yangpan.com' + path))
    assert.equal(response.status, 308)
    assert.equal(response.headers.get('location'), 'https://dotpanda.dev' + path)
  }
})

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { inventory } from './site-release.js'

// A dev build contains only the current preview. Never send it to the live Worker.
if (process.env.WRANGLER_COMMAND !== 'dev') {
  const root = process.env.PANDA_SITE_PACKAGE
  assert.ok(root, 'Use npm run deploy to publish the complete website')
  const { files, sha256 } = JSON.parse(readFileSync(join(root, 'site.json')))
  assert.deepEqual(inventory(root), { files, sha256 }, 'Package changed before upload')
}

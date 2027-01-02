import { checkProduction, packageSite, writeSiteRecord } from './site-release.js'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { checkUpgrade } from './bundle.js'
import { earlierEdition } from './archives.js'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

// Candidate deployment can serve the verified site or rebuild its current descendant.
// The compiler checkout supplies the verifier, never the downloaded artifact.
export function deployment(manifest, compiler, revision, args) {
  const local = args.includes('--local')
  const dry = args.includes('--dry-run')
  assert(
    args.every((arg) => ['--dry-run', '--local'].includes(arg)) &&
      new Set(args).size === args.length,
    'Expected [--dry-run [--local]]',
  )
  assert(!local || dry, 'A local rehearsal cannot be deployed')
  assert.equal(manifest.format, 1)
  assert.equal(manifest.channel, 'development')
  assert.equal(manifest.verificationScope, local ? 'local' : 'cross-platform')
  assert.equal(manifest.compilerVersion, compiler)
  assert.equal(manifest.sourceRevisions.website, revision)
  return { dry, local }
}

// A newer site may carry the same verified compiler inputs plus a signed installer.
// The accepted website revision pins the prior production record for both preflights.
export function checkPromotion(manifest, pinned, previous, installer) {
  assert.deepEqual(manifest, pinned, 'Release record differs from the verified candidate')
  assert.equal(manifest.verificationScope, 'cross-platform')
  assert(earlierEdition(previous.compilerVersion, manifest.compilerVersion), 'Expected a newer release')
  assert.equal(installer.version, manifest.compilerVersion, 'Installer and candidate versions differ')
}

function verifiedCandidate(candidate, args) {
  assert(candidate && !candidate.startsWith('-'), 'Provide the verified candidate directory')
  const root = resolve(candidate)
  const site = resolve(root, 'site')
  assert.equal(git('status', '--porcelain', '--untracked-files=all'), '', 'Expected a clean website checkout')
  const manifest = read(resolve(site, 'ecosystem.json'))
  const currentSite = args[0] === '--current-site'
  const pinned = read('release/ecosystem.json')
  const revision = currentSite ? pinned.sourceRevisions.website : git('rev-parse', 'HEAD')
  const { dry, local } = deployment(
    manifest, read('public/capabilities.json').compiler, revision, currentSite ? args.slice(1) : args,
  )
  if (currentSite) {
    assert(!local, 'A local candidate cannot advance the release record')
    assert.match(revision, /^[0-9a-f]{40}$/)
    git('merge-base', '--is-ancestor', revision, 'HEAD')
  }
  execFileSync(
    'python3',
    [resolve('../panda/tools/ecosystem.py'), 'check', root, ...(local ? ['--local'] : [])],
    { stdio: 'inherit' },
  )
  if (!currentSite) return { site, dry, candidate: true }
  const baseline = JSON.parse(git('show', revision + ':release/ecosystem.json'))
  checkPromotion(manifest, pinned, baseline, read('release/macos/release.json'))
  const rebuilt = packageSite()
  assert.deepEqual(read(join(rebuilt, 'ecosystem.json')), manifest)
  // The release record pins the API catalogs. Bind the Cookbook to its verified copy too.
  assert(readFileSync(join(rebuilt, 'cookbook/examples.json')).equals(
    readFileSync(join(site, 'cookbook/examples.json'))), 'Cookbook differs from the verified candidate')
  return { site: rebuilt, dry, baseline }
}

export function siteOptions(args) {
  assert(args.length === 0 || (args.length === 1 && args[0] === '--dry-run'),
    'Expected npm run deploy [-- --dry-run]')
  return { dry: args.length === 1 }
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const read = path => JSON.parse(readFileSync(path, 'utf8'))

async function liveJson(name) {
  const response = await fetch('https://dotpanda.dev/' + name + '?release=' + Date.now(), {
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(30000),
  })
  assert.ok(response.ok, 'Cannot confirm production ' + name)
  return response.json()
}

function deploymentId() {
  const deployments = JSON.parse(execFileSync('wrangler', ['deployments', 'list', '--json'], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'],
  }))
  const current = deployments.sort((a, b) => b.created_on.localeCompare(a.created_on))[0]
  assert.ok(current?.id, 'Cannot identify the active Cloudflare deployment')
  return current.id
}

async function preflight(next, baseline) {
  const [live, release] = await Promise.all([liveJson('site.json'), liveJson('ecosystem.json')])
  checkProduction(baseline, release)
  assert.match(live.website, /^[0-9a-f]{40}$/)
  git('merge-base', '--is-ancestor', live.website, next.website)
  const main = git('ls-remote', '--exit-code', 'https://github.com/panda-prime/website.git', 'refs/heads/main')
  checkUpgrade(live, next, main.split(/\s/)[0])
  assert.equal(git('rev-parse', 'HEAD'), next.website)
  assert.equal(git('status', '--porcelain', '--untracked-files=all'), '', 'Checkout changed')
  return { website: live.website, digest: live.sha256, deployment: deploymentId() }
}

export function uploadedVersion(output) {
  const uploads = output.trim().split('\n').map(line => JSON.parse(line))
    .filter(entry => entry.type === 'version-upload')
  assert.equal(uploads.length, 1, 'Expected a single Cloudflare version')
  const [upload] = uploads
  assert.equal(upload.worker_name, 'panda-lang-website')
  assert.match(upload.version_id, /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/)
  return upload.version_id
}

async function publish({ site, dry, candidate = false, baseline = read('release/ecosystem.json') }) {
  const temp = mkdtempSync(join(tmpdir(), 'panda-publication-'))
  try {
    // Isolate the upload from other builds that may replace dist/.
    const root = join(temp, 'site')
    cpSync(site, root, { recursive: true })
    const record = candidate
      ? writeSiteRecord(root, git('rev-parse', 'HEAD'))
      : read(join(root, 'site.json'))
    const before = dry ? null : await preflight(record, baseline)
    const output = join(temp, 'version.jsonl')
    const message = 'website ' + record.website
    execFileSync('wrangler', [
      'versions', 'upload', '--config', 'wrangler.jsonc', '--assets', root,
      '--message', message, ...(dry ? ['--dry-run'] : []),
    ], {
      stdio: 'inherit',
      env: { ...process.env, PANDA_SITE_PACKAGE: root, WRANGLER_OUTPUT_FILE_PATH: output },
    })
    if (dry) return
    const version = uploadedVersion(readFileSync(output, 'utf8'))
    assert.deepEqual(await preflight(record, baseline), before, 'Production changed during upload')
    execFileSync('wrangler', [
      'versions', 'deploy', version + '@100%', '--yes', '--message', message,
    ], { stdio: 'inherit' })
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  const candidate = Boolean(args[0] && !args[0].startsWith('-'))
  const target = candidate
    ? verifiedCandidate(args[0], args.slice(1))
    : { ...siteOptions(args), site: packageSite() }
  await publish(target)
}

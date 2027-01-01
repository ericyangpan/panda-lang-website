import { checkProduction, packageSite } from './site-release.js'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Only the site/ subtree of a previously verified candidate is public.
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

function verifiedCandidate(candidate, args) {
  assert(candidate && !candidate.startsWith('-'), 'Provide the verified candidate directory')
  const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
  const root = resolve(candidate)
  const site = resolve(root, 'site')
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
  assert.equal(git('status', '--porcelain', '--untracked-files=all'), '', 'Expected a clean website checkout')
  const manifest = read(resolve(site, 'ecosystem.json'))
  const { dry, local } = deployment(
    manifest, read('public/capabilities.json').compiler, git('rev-parse', 'HEAD'), args,
  )
  execFileSync(
    'python3',
    [resolve('../panda-lang/tools/ecosystem.py'), 'check', root, ...(local ? ['--local'] : [])],
    { stdio: 'inherit' },
  )
  return { site, dry }
}

export function siteOptions(args) {
  assert(args.length === 0 || (args.length === 1 && args[0] === '--dry-run'),
    'Expected npm run deploy [-- --dry-run]')
  return { dry: args.length === 1 }
}

async function website(args) {
  const { dry } = siteOptions(args)
  const site = packageSite()
  if (!dry) {
    const response = await fetch('https://dotpanda.dev/ecosystem.json', {
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(30000),
    })
    assert(response.ok, 'Cannot confirm the deployed compiler')
    checkProduction(JSON.parse(readFileSync(resolve(site, 'ecosystem.json'), 'utf8')), await response.json())
  }
  return { site, dry }
}

if (import.meta.main) {
  const [first, ...args] = process.argv.slice(2)
  const { site, dry } = first && !first.startsWith('-')
    ? verifiedCandidate(first, args)
    : await website(process.argv.slice(2))
  execFileSync(
    'wrangler',
    ['deploy', '--config', 'wrangler.jsonc', '--assets', site, ...(dry ? ['--dry-run'] : [])],
    { stdio: 'inherit' },
  )
}

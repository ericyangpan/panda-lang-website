import { existsSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import upgrades from '../release/edition-upgrades.json' with { type: 'json' }

// Only these byte-for-byte source snapshots can receive the publishing update.
export function publishedDigest(version, digest) {
  const upgrade = upgrades[version]
  return upgrade && digest === upgrade.sourceSha256 ? upgrade.publishedSha256 : digest
}

export function sourceDigest(version, digest) {
  const upgrade = upgrades[version]
  return upgrade && digest === upgrade.publishedSha256 ? upgrade.sourceSha256 : digest
}

export function localizeLinks(text) {
  return text
    .replaceAll('https://panda.yangpan.com/', 'https://dotpanda.dev/')
    .replace(/\bzh(?=\\?\/)/g, 'zh-Hans')
    .replaceAll('progress-zh.js', 'progress-zh-Hans.js')
}

// Mutate only a staged copy. The importer verifies its full output digest.
export function upgradeEdition(root) {
  renameSync(join(root, 'zh'), join(root, 'zh-Hans'))
  const progress = join(root, 'progress-zh.js')
  if (existsSync(progress)) renameSync(progress, join(root, 'progress-zh-Hans.js'))
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.(html|md|js|json|xml|txt|css)$/.test(entry.name)) continue
    const file = join(entry.parentPath, entry.name)
    const input = readFileSync(file, 'utf8')
    let output = localizeLinks(input)
    if (entry.name === 'examples.json') {
      output = output.replaceAll('"zh":', '"zh-Hans":')
    } else if (entry.name === 'style.css') {
      output = output
        .replace('right: -5.5%;', 'right: -4%;')
        .replace('min(85%, 74rem)', 'min(calc(100% - 2 * clamp(1rem, 4vw, 5rem)), 75rem)')
        .replace('  .wrap {\n    width: 90%;\n  }\n', '')
    } else if (entry.name === 'docs.css') {
      output = output.replace('var(--gutter)), 88rem)', 'var(--gutter)), 75rem)')
    } else if (entry.name === 'about.css') {
      output = output.replace('  max-width: 51rem;\n', '').replace('.about p {', '.about p {\n  max-inline-size: 70ch;')
    }
    if (output !== input) writeFileSync(file, output)
  }
}

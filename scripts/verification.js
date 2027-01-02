import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

function digest(files) {
  const hash = createHash('sha256')
  for (const path of [...files].sort()) {
    const bytes = readFileSync(path)
    hash
      .update(path.replaceAll('\\', '/') + '\0' + bytes.length + '\0')
      .update(bytes)
  }
  return hash.digest('hex')
}

function files(root) {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name).replaceAll('\\', '/'))
}

export function evidence() {
  const { compiler, symbols } = JSON.parse(
    readFileSync('public/capabilities.json', 'utf8'),
  )
  return {
    compiler,
    symbols: symbols.length,
    examples: symbols.filter((x) => x.kind === 'function').length,
    // These content hashes catch stale inputs in standalone CI. They are not
    // a substitute for running the matching compiler during release verification.
    sha256: {
      catalog: digest(['public/capabilities.json']),
      grammar: digest(['vendor/panda.tmLanguage.json']),
      programs: digest(files('examples')),
      browser: digest(['public/runtime.js', ...files('public/demos')]),
      verifier: digest(
        files('scripts').filter((path) =>
          /\/(changes|cookbook|cookbook-pages|demos|examples|standard-calls|verification|verify-.*)\.js$/.test(
            path,
          ),
        ),
      ),
    },
  }
}

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const editionPath = (compiler) => `/v/${compiler}/`

export function writeDiscovery(dist, compiler) {
  const rules = join(dist, '_redirects')
  const redirects = new Set(
    existsSync(rules)
      ? readFileSync(rules, 'utf8')
          .trim()
          .split(/\r?\n/)
          .map((line) => line.split(/\s+/)[0])
      : [],
  )
  const pages = readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((file) => file.isFile() && file.name === 'index.html')
    .map((file) => relative(dist, file.parentPath).split(sep).join('/'))
    .map((dir) => (dir ? '/' + dir + '/' : '/'))
    .filter((page) => /^\/(?:zh-Hans\/)?(?:(?:docs|std|cookbook|design|about|progress|tools)\/.*)?$/.test(page))
    .filter((page) => !redirects.has(page))
    .sort()
  const preview = {
    version: compiler,
    path: editionPath(compiler),
    status: 'preview',
    pages,
  }
  const index = {
    format: 1,
    preview: compiler,
    default: null,
    versions: [preview],
  }
  writeFileSync(
    join(dist, 'versions.json'),
    JSON.stringify(index, null, 2) + '\n',
  )
}

function agentGuide(base, compiler, commands, example) {
  const pinned = base + editionPath(compiler)
  const [refs, impact, check, verify] = commands.inspect
  const [init, cd, , run] = commands.create
  return [
    `# Panda ${compiler} (preview)`,
    '',
    '> Panda is a statically typed language designed for humans to read and agents to write. The compiler checks each call against its declared contract.',
    '',
    '## 1. Understand the workspace',
    '',
    'For an existing project, start in the directory containing `Panda.toml`. Read the surrounding code and tests. Keep `Panda.lock` intact unless the task changes dependencies.',
    `Run \`panda --version\` and \`panda capabilities --json\` with the workspace compiler. Match \`compiler\` to an entry in the [version index](${base}/versions.json). Use its \`path\` for subsequent requests. The numeric \`version\` identifies the JSON schema.`,
    '',
    'Preview builds can share a version number. Check `previewSources.compiler` in `/site.json` for the documented source revision and `compilerVersion` in `/ecosystem.json` for the cross-platform release.',
    '',
    '## 2. Discover the contract',
    '',
    `Run \`${commands.lookup[0]}\`. Check \`ok\`, the receiver, argument labels, return type, constraints and any \`fails\`, \`uses\` or \`forbids\` clauses. Prefer the local contract when builds differ. If the query fails, report local support as unverified.`,
    '',
    `- [API contracts](${pinned}capabilities.json)`,
    `- [Standard library examples](${pinned}std/examples.json)`,
    `- [Cookbook tasks](${pinned}cookbook/examples.json)`,
    '',
    'Check the `compiler` field in each catalog against the workspace before using its entries.',
    '',
    '## 3. Write a small program',
    '',
    '`Array.get` returns `Option[T]`. Use `value_or` to supply a fallback when the index is out of range. Declare `uses Console` on `main` and use `do` for each print call. Save this example as `example.panda` in an empty directory.',
    '',
    '```panda',
    example.source.trimEnd(),
    '```',
    '',
    `Run \`${example.command}\`. Expect ${example.output.split('\n').map(line => '`' + line + '`').join(' followed by ')} on separate lines.`,
    '',
    '## 4. Diagnose a failure',
    '',
    'Run `panda check example.panda --json`. If you omit `uses Console`, both print calls produce `E0501` (`undeclared_effect`) with `Console` in `missingEffects`. Restore the declaration and check again.',
    '',
    'Use the diagnostic code and kind to select a fix. Source spans are zero-based UTF-8 byte ranges with an exclusive end. Review affected callers before widening a public contract.',
    '',
    '## 5. Verify a project',
    '',
    `For a fresh project, run \`${init}\` in a separate directory, then \`${cd}\`. To trace a change to the starter function, use \`${refs}\` for references or \`${impact}\` for callers and tests. In an existing project, substitute the symbol you changed.`,
    '',
    '```sh',
    check,
    commands.editor[1],
    verify,
    '```',
    '',
    `Review the suggested edits before applying them. After any edit, repeat the checks. Require exit code 0, \`ok: true\` and passing check, lint and test stages. An empty \`diagnostics\` array alone cannot establish success. In the starter project, \`${run}\` prints \`144\`.`,
    '',
    '## Documentation for this preview',
    '',
    `- [Agent guide and index](${pinned}llms.txt)`,
    `- [Full English documentation](${pinned}llms-full.txt)`,
    `- [MIT license](${base}/LICENSE.txt)`,
  ].join('\n')
}

// Preserve the UTF-8 byte, scalar and grapheme counts in the English examples.
// Keep the human-facing pages and the compiler-verified catalogs unchanged.
function agentArticle(path, markdown) {
  if (path === '/design/') return markdown.replace(/^\p{Script=Han} · /gmu, '')
  if (path === '/docs/input/' || path === '/std/text/')
    return markdown.replaceAll('熊猫', '☆★')
  if (path === '/cookbook/first-unique/' || path === '/cookbook/reverse-text/')
    return markdown.replaceAll('猫', '★')
  return markdown
}

export function writeAgentDocs(dist, base, compiler, commands, example, pages) {
  const guide = agentGuide(base, compiler, commands, example)
  const index = [guide]
  const full = [guide + '\n']
  const tasks = pages.filter(page => page.cookbook && page.url !== '/cookbook/').length
  let group
  for (const page of pages) {
    const { url, md, title } = page
    full.push(agentArticle(url, md))
    // The Cookbook index links all tasks. Keep the initial context small.
    if (page.cookbook && url !== '/cookbook/') continue
    const heading = page.group ?? 'Project'
    if (heading !== group) {
      group = heading
      index.push('', '## ' + group, '')
    }
    const label = page.cookbook ? `${title} (${tasks} tasks by topic)` : title
    const hint = page.cookbook ? ' — Append `index.md` to a task URL to read its Markdown.' : ''
    index.push(`- [${label}](${base}${url}index.md)${hint}`)
  }
  writeFileSync(join(dist, 'llms.txt'), index.join('\n') + '\n')
  writeFileSync(join(dist, 'llms-full.txt'), full.join('\n---\n\n'))
}

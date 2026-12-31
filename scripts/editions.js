import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { marked } from 'marked'

// Handle the emitted Markdown destinations without changing the checked
// programs, shell commands, output, or inline examples on the same page.
export function markdownLinks(markdown, rewrite) {
  return marked.lexer(markdown).map(({ type, raw }) =>
    type === 'code'
      ? raw
      : raw.replace(
          /(`+)(?!`)[\s\S]*?\1(?!`)|(\]\(\s*<?)([^\s)>]+)/g,
          (match, code, before, href) => code ? match : before + rewrite(href),
        ),
  ).join('')
}

function editionLink(value, base, prefix) {
  const absolute = value === base || value.startsWith(base + '/')
  const path = absolute ? value.slice(base.length) || '/' : value
  if (
    !/^\/(?!\/)/.test(path) ||
    /^\/(?:versions\.json|archive-receipt\.json|next|v)(?:[/?#]|$)/.test(path)
  ) return value
  return (absolute ? base : '') + prefix + path
}

function htmlLinks(html, rewrite) {
  return html.replace(/<[a-z][^>]*>/gi, (tag) => {
    const og = /^<meta\s[^>]*property=["']og:(?:image|url)["']/.test(tag)
    return tag.replace(
      /(\s[\w:-]+=)(["'])(.*?)\2/g,
      (attr, key, quote, value) => {
        if (!/^\s(?:href|src|data-root)=$/.test(key) && !(og && key === ' content='))
          return attr
        return key + quote + rewrite(value) + quote
      },
    )
  })
}

function scopedText(file, read, rewrite) {
  if (file.endsWith('.html')) return htmlLinks(read(), rewrite)
  if (file.endsWith('.md') || file === 'llms.txt' || file === 'llms-full.txt')
    return markdownLinks(read(), rewrite)
  if (file.endsWith('.css'))
    return read().replace(/url\((["']?)([^)"']+)\1\)/g,
      (_, quote, url) => 'url(' + quote + rewrite(url) + quote + ')')
  if (file.endsWith('/search.json')) {
    const records = JSON.parse(read())
    for (const item of records) item.href = rewrite(item.href)
    return JSON.stringify(records)
  }
  if (file === 'std/examples.json') {
    const catalog = JSON.parse(read())
    catalog.licenseUrl = rewrite(catalog.licenseUrl)
    for (const item of Object.values(catalog.examples)) {
      item.url = rewrite(item.url)
      item.zhUrl = rewrite(item.zhUrl)
    }
    return JSON.stringify(catalog, null, 2) + '\n'
  }
  if (file === 'sitemap.xml')
    return read().replace(/<loc>([^<]+)<\/loc>/g,
      (_, url) => '<loc>' + rewrite(url) + '</loc>')
  if (file === 'robots.txt')
    return read().replace(/^(Allow: |Sitemap: )(.+)$/gm,
      (_, field, url) => field + rewrite(url))
}

// Cloudflare reads routing rules only at the root of the asset directory.
// A named capture preserves the requested edition on legacy library routes.
function scopeRules() {
  const prefixes = ['/next', '/v/:version']
  const headers = readFileSync('public/_headers', 'utf8').trimEnd().split('\n\n')
  const local = headers.filter((rule) => !rule.startsWith('/*'))
  const rules = readFileSync('dist/_redirects', 'utf8').trimEnd().split('\n')
    .filter((rule) => !/^\/(next|v)\//.test(rule))
  writeFileSync('dist/_headers', [
    ...headers,
    ...prefixes.flatMap((prefix) => local.map((rule) => prefix + rule)),
  ].join('\n\n') + '\n')
  writeFileSync('dist/_redirects', [
    ...rules,
    ...prefixes.flatMap((prefix) =>
      rules.map((rule) => rule.replace(/(^| )\//g, '$1' + prefix + '/'))),
  ].join('\n') + '\n')
}

export function buildEditions(base, compiler) {
  if (!/^\d+\.\d+\.\d+$/.test(compiler)) throw Error('Invalid compiler version')
  // Take one snapshot before writing either edition. Discovery and deployment
  // metadata remain site-wide. Modules load imports and demos relative to themselves.
  const files = readdirSync('dist', { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative('dist', join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
    .filter((file) => !/^(?:next\/|v\/|_headers$|_redirects$|versions\.json$|archive-receipt\.json$)/.test(file))
    .sort()

  for (const prefix of ['/next', '/v/' + compiler]) {
    const rewrite = (url) => editionLink(url, base, prefix)
    for (const file of files) {
      const source = join('dist', file)
      const destination = join('dist', prefix, file)
      mkdirSync(dirname(destination), { recursive: true })
      const text = scopedText(file, () => readFileSync(source, 'utf8'), rewrite)
      if (text === undefined) copyFileSync(source, destination)
      else writeFileSync(destination, text)
    }
  }
  scopeRules()
}

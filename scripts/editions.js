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
  const result = marked
    .lexer(markdown)
    .map(({ type, raw }) => {
      if (type === 'code') return raw
      return raw.replace(
        /(`+)(?!`)[\s\S]*?\1(?!`)|(?<!\\)(\[[^\]\n]*\]\(\s*<?)([^\s)>]+)/g,
        (match, code, before, href) => code ? match : before + rewrite(href),
      )
    })
    .join('')
  // Marked normalizes newlines, even in verbatim code blocks.
  if (!markdown.includes('\r')) return result
  const endings = markdown.match(/\r\n?|\n/g)
  let i = 0
  return result.replace(/\n/g, () => endings[i++])
}

export function editionLink(value, base, prefix) {
  const absolute = value.startsWith(base)
  let path = absolute ? value.slice(base.length) : value
  if (absolute && /^(?:[?#]|$)/.test(path)) path = '/' + path
  if (
    !/^\/(?!\/)/.test(path) ||
    /^\/(?:versions\.json|archive-receipt\.json|next|v)(?:[/?#]|$)/.test(path)
  )
    return value
  return (absolute ? base : '') + prefix + path
}

function htmlLinks(html, rewrite) {
  return html.replace(/<[a-z][^>]*>/gi, (tag) => {
    const og = /^<meta\s[^>]*property=["']og:(?:image|url)["']/.test(tag)
    return tag.replace(
      /\s([\w:-]+)=(["'])(.*?)\2/g,
      (attr, key, quote, value) => {
        if (!['href', 'src', 'data-root'].includes(key) && !(og && key === 'content'))
          return attr
        return attr[0] + key + '=' + quote + rewrite(value) + quote
      },
    )
  })
}

function scopedText(file, read, rewrite) {
  if (file.endsWith('.html')) return htmlLinks(read(), rewrite)
  if (file.endsWith('.md') || file === 'llms.txt' || file === 'llms-full.txt')
    return markdownLinks(read(), rewrite)
  if (file.endsWith('.css'))
    return read().replace(
      /url\((["']?)([^)"']+)\1\)/g,
      (_, quote, url) => 'url(' + quote + rewrite(url) + quote + ')',
    )
  if (file.endsWith('/search.json')) {
    const records = JSON.parse(read())
    for (const item of records) item.href = rewrite(item.href)
    return JSON.stringify(records)
  }
  if (file === 'std/examples.json' || file === 'cookbook/examples.json') {
    const catalog = JSON.parse(read())
    catalog.licenseUrl = rewrite(catalog.licenseUrl)
    for (const item of Object.values(catalog.examples)) {
      item.url = rewrite(item.url)
      item.zhUrl = rewrite(item.zhUrl)
    }
    return JSON.stringify(catalog, null, 2) + '\n'
  }
  if (file === 'sitemap.xml')
    return read().replace(
      /<loc>([^<]+)<\/loc>/g,
      (_, url) => '<loc>' + rewrite(url) + '</loc>',
    )
  if (file === 'robots.txt')
    return read().replace(
      /^(Allow: |Sitemap: )(.+)$/gm,
      (_, field, url) => field + rewrite(url),
    )
}

// Cloudflare reads routing rules only at the root of the asset directory.
// A named capture preserves the requested edition on legacy library routes.
function scopeRules() {
  const prefixes = ['/next', '/v/:version']
  const rootRule = (rule) => !/^\/(next|v)\//.test(rule)
  const headers = readFileSync('dist/_headers', 'utf8')
    .trimEnd()
    .split('\n\n')
    .filter(rootRule)
  const local = headers.filter((rule) => !rule.startsWith('/*'))
  const rules = readFileSync('dist/_redirects', 'utf8')
    .trimEnd()
    .split('\n')
    .filter(rootRule)
  const redirects = [...rules]
  for (const prefix of prefixes) {
    for (const rule of local) headers.push(prefix + rule)
    for (const rule of rules)
      redirects.push(rule.replace(/(^| )\//g, '$1' + prefix + '/'))
  }
  writeFileSync('dist/_headers', headers.join('\n\n') + '\n')
  writeFileSync('dist/_redirects', redirects.join('\n') + '\n')
}

export function buildEditions(base, compiler) {
  if (!/^\d+\.\d+\.\d+$/.test(compiler)) throw Error('Invalid compiler version')
  // Snapshot the root before writing either edition. Discovery and deployment
  // metadata stay site-wide. Modules load imports and demos relative to themselves.
  const excluded = new Set([
    'next', 'v', '_headers', '_redirects', 'versions.json', 'archive-receipt.json',
  ])
  const files = readdirSync('dist', { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      relative('dist', join(entry.parentPath, entry.name)).replaceAll('\\', '/'),
    )
    .filter((file) => !excluded.has(file.split('/')[0]))
    .sort()

  for (const prefix of ['/next', '/v/' + compiler]) {
    const rewrite = (url) => editionLink(url, base, prefix)
    for (const file of files) {
      const destination = join('dist', prefix, file)
      // Astro renders the two localized edition homepages without a site installer.
      const home = file === 'index.html' || file === 'zh-Hans/index.html'
      const source = home ? destination : join('dist', file)
      mkdirSync(dirname(destination), { recursive: true })
      const text = scopedText(file, () => readFileSync(source, 'utf8'), rewrite)
      if (text === undefined) copyFileSync(source, destination)
      else writeFileSync(destination, text)
    }
  }
  scopeRules()
}

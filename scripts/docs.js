import { loadCookbook } from './cookbook.js'
import { cookbookPages } from './cookbook-pages.js'
import { aboutPage } from './about.js'
import { toolsPage } from './tools.js'
import { progressPage } from './progress.js'
import { designPage } from './design.js'
import {
  catalog,
  program,
  loadExamples,
  defaultCommand,
  guideFiles,
} from './examples.js'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { marked } from 'marked'
import { agentIntroduction, writeDiscovery } from './discovery.js'
import { pageTemplate } from './docs-template.js'
import { markdownLinks } from './editions.js'
import { icon } from './icons.js'
import { highlight } from './highlight.js'

const groups = [
  ['Getting started', '快速入门', ['index', 'input']],
  [
    'Language guide',
    '语言指南',
    [
      'values',
      'functions',
      'control',
      'errors',
      'contracts',
      'records',
      'numbers',
      'storage',
    ],
  ],
  ['Tooling', '开发工具', ['projects', 'tests', 'editor']],
  ['For agents', '智能体指南', ['agents', 'diagnostics']],
  ['Language reference', '语言参考', ['syntax', 'expressions', 'modules']],
]
const library = [
  [
    'API reference',
    'API 参考',
    ['std', 'collections', 'text', 'math', 'json', 'host'],
  ],
]
const examples = loadExamples()
const compatibility = JSON.parse(readFileSync('release/macos/compatibility.json', 'utf8'))
const installer = JSON.parse(readFileSync('release/macos/release.json', 'utf8'))
if (installer.sha256 !== compatibility.sha256 || installer.version !== compatibility.version)
  throw Error('Review example compatibility with the macOS installer')

function previewNote(zh) {
  return zh
    ? '在 Mac 上运行这段代码需要[从源码构建预览版](/zh/docs/projects/#install)。当前安装包尚不支持此示例。'
    : 'To run this example on a Mac, [build the preview from source](/docs/projects/#install). The current installer lacks support for this example.'
}

const cookbook = loadCookbook(examples)
const commands = JSON.parse(
  readFileSync('examples/guides/commands.json', 'utf8'),
)
const descriptions = JSON.parse(readFileSync('docs/symbols.json', 'utf8'))
const fence = '```'
const escape = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const constraints = {
  '0 <= from <= to <= length()': '0 <= from <= to <= length()',
  'to is exclusive': '不包含 to 所指的位置',
  'T cannot be another Result': 'T 不能再是 Result 类型',
  'returns None when index < 0 or index >= length()':
    '当 index < 0 或 index >= length() 时返回 None',
  'positive distances rotate left, negative distances rotate right':
    '正数向左轮换，负数向右轮换',
  'items sorted by T.before?': 'items 须按 T.before? 指定的顺序排列',
  'both inputs sorted by T.before?': '两个输入数组都须按 T.before? 指定的顺序排列',
  '0 <= index <= length()': '0 <= index <= length()',
  '0 <= index < length()': '0 <= index < length()',
  '0 <= length <= length()': '0 <= length <= length()',
  'O(1)': 'O(1)',
  'T is a storable value': 'T 是可存储的值',
  'copy on write': '写时复制',
  'T supports ==': 'T 支持 ==',
  'returns None for an empty array': '空数组返回 None',
  'both indices must be from 0 through length() - 1':
    '两个索引均需在 0 到 length() - 1 之间',
  'start and end are Int': '起止位置均为 Int',
  'end is exclusive': '不含结束位置',
  'T is a storable value or Byte': 'T 是可存储的值或 Byte',
  'unavailable on Buffer[Byte]': '不适用于 Buffer[Byte]',
  'a byte reads as an Int from 0 through 255': '字节读取为 0 到 255 的 Int',
  'value must be from 0 through 255': '值必须在 0 到 255 之间',
  'K is Int, String, Bool, a scalar domain or a payload-free enum':
    'K 为 Int、String、Bool、标量领域类型或无载荷枚举',
  'V is a storable value': 'V 是可存储的值',
  'insertion order': '插入顺序',
  'first insertion order': '首次插入顺序',
  'E is the error type or error set of the argument':
    'E 是实参的错误类型或错误集合',
  'fallback is evaluated even for Some': '即使是 Some 也会对备用值求值',
  'T is Int, Float, Decimal, Bool or String':
    'T 为 Int、Float、Decimal、Bool 或 String',
  'T is a Map key': 'T 可用作 Map 的键',
  'T is copyable': 'T 可复制',
  'GET --allow-http <exact URL> or --mock-network <response>':
    'GET --allow-http <精确 URL> 或 --mock-network <响应>',
}

function contract(symbol, zh) {
  const blocks = [symbol, ...(symbol.additionalForms || [])].map((form) => {
    const signature =
      (form.receiver ? form.receiver + '.' : '') + form.signature
    const lines = [signature]
    for (const key of ['fails', 'uses', 'forbids']) {
      const items = form[key] ?? symbol[key]
      if (items.length) lines.push('  ' + key + ' ' + items.join(', '))
    }
    for (const rule of form.constraints) {
      if (zh && !constraints[rule])
        throw Error(
          'Missing constraint translation for ' + symbol.name + ' ' + rule,
        )
      lines.push('# ' + (zh ? constraints[rule] : rule))
    }
    return [fence + 'text', ...lines, fence].join('\n')
  })
  const summary = descriptions[symbol.name]?.[zh ? 'zh' : 'en']
  if (!summary?.trim()) throw Error('Missing description for ' + symbol.name)
  if (symbol.kind === 'function') {
    const example = examples[symbol.name]
    if (!example) throw Error('Missing example for ' + symbol.name)
    const code = (language, text) => [fence + language, text, fence].join('\n')
    if (compatibility.sourceOnlyExamples.includes(symbol.name)) blocks.push(previewNote(zh))
    blocks.push(code('panda', example.source.trimEnd()))
    if (example.command !== defaultCommand)
      blocks.push(code('sh', example.command))
    if (example.request) {
      blocks.push(
        zh ? '在另一个终端发送请求' : 'Send a request from a second terminal',
      )
      blocks.push(code('sh', example.request))
    }
    const label = example.request
      ? zh
        ? '响应正文'
        : 'Response body'
      : zh
        ? '预期输出'
        : 'Expected output'
    blocks.push('**' + label + '**', code('text', example.output))
  }
  return ['### ' + symbol.name, summary, ...blocks].join('\n\n')
}

function readPages(zh) {
  const used = new Set()
  const pages = [...groups, ...library].flatMap((group) => {
    const [en, cn, slugs] = group
    const isLibrary = library.includes(group)
    return slugs.map((slug) => {
      const path =
        (isLibrary ? 'std/' : 'docs/') +
        (slug === 'index' || slug === 'std' ? '' : slug + '/')
      const url = (zh ? '/zh/' : '/') + path
      const template = readFileSync(
        'docs/' + (zh ? 'zh' : 'en') + '/' + slug + '.md',
        'utf8',
      )
      marked.walkTokens(marked.lexer(template), (token) => {
        if (token.type === 'code' && !['json', 'text'].includes(token.lang))
          throw Error('Use a checked demo, guide or command block in ' + slug)
      })
      const source = template
        .trim()
        .replaceAll('{{version}}', catalog.compiler)
        .replace(/\{\{commands:(\w+)\}\}/g, (_, key) =>
          [fence + 'sh', ...commands[key], fence].join('\n'),
        )
        .replace(/\{\{(demo|guide|diagnostic):(\w+)\}\}/g, (_, mode, file) => {
          if (mode === 'diagnostic')
            return [
              fence + 'json',
              readFileSync(
                'examples/guides/' + file + '.json',
                'utf8',
              ).trimEnd(),
              fence,
            ].join('\n')
          const code = program(mode + 's', file).trimEnd()
          const block = [fence + 'panda ' + mode + ' ' + file, code, fence].join('\n')
          return mode === 'demo' && compatibility.sourceOnlyDemos.includes(file)
            ? block + '\n\n' + previewNote(zh)
            : block
        })
        .replace(/\{\{api:([\w.,]+)\}\}/g, (_, list) =>
          list
            .split(',')
            .flatMap((prefix) => {
              const matches = catalog.symbols.filter(
                (s) => s.name === prefix || s.name.startsWith(prefix + '.'),
              )
              if (!matches.length) throw Error('Unknown API group ' + prefix)
              return matches.map((s) => {
                if (used.has(s.name))
                  throw Error('Duplicate API entry ' + s.name)
                used.add(s.name)
                return contract(s, zh)
              })
            })
            .join('\n\n'),
        )
      if (/\{\{[\w:]+/.test(source))
        throw Error('Unresolved directive in ' + slug)
      const [start, ...rest] = source.split(/\n(?=##+ )/)
      const [title, ...intro] = start.slice(2).trim().split('\n')
      const sections = rest.map((part) => {
        const [heading, ...body] = part.split('\n')
        const isApi = heading.startsWith('### ')
        const name = heading.slice(4)
        const [, label, id] = isApi
          ? [
              null,
              name,
              'api-' +
                name.replaceAll('!', '-mut').replaceAll('?', '-predicate'),
            ]
          : heading.match(/^## (.+) \{#([\w-]+)\}$/)
        return { label, id, isApi, body: body.join('\n').trim() }
      })
      return {
        url,
        path,
        library: isLibrary,
        group: zh ? cn : en,
        title,
        intro: intro.join('\n').trim(),
        sections,
        source,
      }
    })
  })
  if (used.size !== catalog.symbols.length)
    throw Error('Incomplete API coverage')
  return pages
}

function codeBlock({ text, lang = '' }, t) {
  if (lang === 'text')
    return `<pre role="region" aria-label="${t.plainText}" tabindex="0"><code>${escape(text)}</code></pre>`
  const [type, mode, name] = lang.split(' ')
  const file = mode === 'demo' ? name : undefined
  const label =
    mode === 'guide'
      ? guideFiles[name]
      : file
        ? file + '.panda'
        : type === 'panda'
          ? 'example.panda'
          : type
  if (!label) throw Error('Missing code label for ' + lang)
  const code = type === 'panda' ? highlight(text) : escape(text)
  const copy = `<button type="button" class="copy-code" aria-label="${t.copy}" title="${t.copy}">${icon('copy')}</button>`
  const header = `<div class="code-head">${icon(type === 'sh' ? 'terminal' : 'code')}${label}${copy}${file ? `<button type="submit" class="run">${icon('play')}${t.run}</button>` : ''}</div>`
  const pre = `<pre role="region" aria-label="${label}" tabindex="0"><code>${code}</code></pre>`
  if (!file) return `<div class="snippet">${header}${pre}</div>`
  const input =
    file === 'hello'
      ? `<label>${t.input}<input maxlength="80" value="Panda" autocomplete="off"></label>`
      : ''
  return `<form class="snippet" data-program="${file}">${header}${pre}${input}<div class="response">${icon('terminal')}${t.output}<output>${t.ready}</output></div></form>`
}

function renderPage(page, t) {
  const renderer = {
    code: (token) => codeBlock(token, t),
    html: (token) => escape(token.text),
  }
  const parser = new marked.Renderer()
  Object.assign(parser, renderer)
  const render = (src) => marked.parse(src, { renderer: parser })
  return (
    render(page.intro) +
    page.sections
      .map(({ label, id, isApi, body }, index) => {
        const tag = isApi ? 'h3' : 'h2'
        let html = render(body)
        if (!isApi && page.library) {
          const members = []
          for (let n = index + 1; page.sections[n]?.isApi; n++) {
            const member = page.sections[n]
            if (examples[member.label])
              members.push(
                `<a href="#${member.id}">${member.label.replace(/^std\.\w+\./, '')}</a>`,
              )
          }
          if (members.length)
            html += `<div class="members">${members.join('')}</div>`
        }
        return `<section class="${isApi ? 'contract' : 'chapter'}"><${tag} id="${id}"><a href="#${id}">${escape(label)}${icon('hash')}</a></${tag}>${html}</section>`
      })
      .join('')
  )
}

function recipePages(zh, pages) {
  const recipes = cookbookPages(cookbook, zh, pages, catalog.compiler)
  for (const id of compatibility.sourceOnlyTasks) {
    const page = recipes.find(p => p.path === 'cookbook/' + id + '/')
    if (!page) throw Error('Unknown Cookbook task ' + id)
    const note = previewNote(zh)
    page.source = page.source.replace(page.intro, () => page.intro + '\n\n' + note)
    page.intro += '\n\n' + note
  }
  return recipes
}

export function buildDocs(base) {
  const licenseUrl = base + '/LICENSE.txt'
  const links = [base + '/', base + '/zh/']
  const intro = agentIntroduction(base, catalog.compiler, commands.lookup[0])
  const index = [intro, '', '[MIT License](' + licenseUrl + ')']
  const published = {}
  const recipes = {}
  const full = [intro + '\n']
  const redirects = []
  for (const zh of [false, true]) {
    const pages = readPages(zh)
    pages.push(...recipePages(zh, pages))
    const search = []
    const root = pages[0].url
    index.push('', '## ' + (zh ? '简体中文' : 'English'), '')
    for (const p of pages) {
      const siblings = pages.filter((item) => item.library === p.library && item.cookbook === p.cookbook)
      if (p.library && p !== siblings[0]) {
        const legacy = p.url.replace('/std/', '/docs/')
        for (const suffix of ['', 'index.md'])
          redirects.push(legacy + suffix + ' ' + p.url + suffix + ' 301')
        redirects.push(legacy.slice(0, -1) + ' ' + p.url + ' 301')
      }
      const url = base + p.url
      if (p.library && !zh) {
        for (const { label, id, isApi } of p.sections) {
          if (!isApi || !examples[label]) continue
          published[label] = {
            url: url + '#' + id,
            zhUrl: base + '/zh' + p.url + '#' + id,
            description: descriptions[label],
            ...examples[label],
          }
        }
      }
      if (!zh && p.cookbook && p.path !== 'cookbook/') {
        const id = p.path.split('/')[1]
        recipes[id] = { url, zhUrl: base + '/zh' + p.url, ...cookbook.recipes[id] }
      }
      const dir = 'dist' + p.url
      mkdirSync(dir, { recursive: true })
      const article =
        p.source
          .replace(/^```panda (?:demo|guide) \w+$/gm, '```panda')
          .replace(/ \{#[\w-]+\}$/gm, '')
          .replace(/^# .+$/m, (heading) =>
            [
              heading,
              '',
              `[${zh ? '网页版' : 'Web version'}](${url}) · [MIT](${licenseUrl})`,
            ].join('\n'),
          ) + '\n'
      const md = markdownLinks(article, (href) =>
        /^\/(?!\/)/.test(href) ? base + href : href,
      )
      writeFileSync(dir + 'index.md', md)
      const html = pageTemplate({
        base,
        pages: siblings,
        i: siblings.indexOf(p),
        zh,
        version: catalog.compiler,
        renderPage,
      })
      writeFileSync(dir + 'index.html', html)
      links.push(url)
      index.push('- [' + p.title + '](' + url + 'index.md)')
      full.push(md)
      const records = [{ body: p.intro }, ...p.sections]
      for (const { id, label, body } of records)
        search.push({
          href: p.url + (id ? '#' + id : ''),
          page: p.title,
          title: label || p.title,
          text: body
            .replace(/^```.*$/gm, '')
            .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
            .replace(/[`*|]/g, '')
            .replace(/\s+/g, ' ')
            .trim(),
        })
    }

    for (const render of [aboutPage, designPage, progressPage, toolsPage]) {
      const page = render(base, zh, catalog.compiler)
      const folder = 'dist' + page.url
      mkdirSync(folder, { recursive: true })
      writeFileSync(folder + 'index.html', page.html)
      writeFileSync(folder + 'index.md', page.md)
      links.push(base + page.url)
      index.push('- [' + page.title + '](' + base + page.url + 'index.md)')
      full.push(page.md)
      if (render === toolsPage)
        search.push({ href: page.url, page: page.title, title: page.title, text: page.md.replace(/\s+/g, ' ') })
    }
    writeFileSync('dist' + root + 'search.json', JSON.stringify(search))
  }
  writeFileSync(
    'dist/std/examples.json',
    JSON.stringify(
      { compiler: catalog.compiler, license: 'MIT', licenseUrl, examples: published },
      null,
      2,
    ) + '\n',
  )
  writeFileSync(
    'dist/cookbook/examples.json',
    JSON.stringify({
      compiler: catalog.compiler, license: 'MIT', licenseUrl,
      categories: Object.fromEntries(cookbook.groups.map(({ id, name }) => [id, name])),
      examples: recipes,
    }, null, 2) + '\n',
  )
  writeFileSync('dist/_redirects', redirects.join('\n') + '\n')
  writeFileSync('dist/llms.txt', index.join('\n') + '\n')
  writeFileSync('dist/llms-full.txt', full.join('\n---\n\n'))
  writeFileSync(
    'dist/sitemap.xml',
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      links.map((link) => `  <url><loc>${link}</loc></url>`).join('\n') +
      '\n</urlset>\n',
  )
  writeDiscovery('dist', catalog.compiler)
}

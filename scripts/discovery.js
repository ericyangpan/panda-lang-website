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
    .filter((page) => /^\/(?:zh\/)?(?:(?:docs|std|cookbook|design|about|progress|tools)\/.*)?$/.test(page))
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

export function agentIntroduction(base, compiler, lookup) {
  const pinned = base + editionPath(compiler)
  return [
    `# Panda ${compiler} (preview · 开发预览)`,
    '',
    '> Panda programming language documentation · Panda 编程语言文档',
    '',
    `Use the workspace compiler for API queries such as \`${lookup}\`. If the query fails, treat local support as unverified.`,
    `Read the [version index](${base}/versions.json) once. Match the returned \`compiler\` to a version and use its \`path\` for all files. Check that both JSON files report the same \`compiler\`.`,
    '',
    `用工作区实际使用的编译器运行 \`${lookup}\`，确认本地支持的接口。若无法查询，本地支持情况仍待确认。`,
    '读取一次版本索引，按查询返回的 `compiler` 选择对应版本。所有文件都从该版本的 `path` 读取，并核对两个 JSON 文件中的 `compiler` 字段。',
    '',
    'Check `compilerVersion` in the compiler release record at `/ecosystem.json`. For a development preview, use `previewSources.compiler` from `/site.json` to select the exact source revision. Version numbers can match different builds.',
    '请核对编译器发布记录 `/ecosystem.json` 中的 `compilerVersion`。开发预览版的编译器提交见 `/site.json` 中的 `previewSources.compiler`。同一版本号可能对应不同构建。',
    '',
    `[API contracts](${pinned}capabilities.json) · [Standard library examples](${pinned}std/examples.json)`,
    `[Cookbook tasks](${pinned}cookbook/examples.json)`,
    `[Page index](${pinned}llms.txt) · [All pages](${pinned}llms-full.txt)`,
  ].join('\n')
}

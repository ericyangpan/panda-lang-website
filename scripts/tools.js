import { marked } from 'marked'
import { tooling } from './content.js'
import { icon } from './icons.js'
import { projectPage } from './project.js'

export function toolsPage(base, zh, version) {
  const t = (en, cn) => zh ? cn : en
  const home = zh ? '/zh/' : '/'
  const title = t('Developer tools', '开发工具')
  const description = t(
    'Set up your editor, run a Panda project and check changes with the compiler.',
    '配置编辑器，运行第一个 Panda 项目，再用编译器验证每一次修改。',
  )
  const setup = zh ? tooling + '/blob/main/README.zh-CN.md' : tooling
  const editors = [
    ['visualstudiocode', 'VS Code', 'TextMate', 'vsix',
      t('Install editors/vscode/panda.vsix with Install from VSIX. Enable the language client for diagnostics and completion.',
        '通过 Install from VSIX 安装 editors/vscode/panda.vsix。启用语言客户端后，可查看诊断和补全建议。')],
    ['jetbrains', 'JetBrains', 'TextMate', 'jetbrains',
      t('Enable the TextMate plugin and add dist/jetbrains under Editor → TextMate Bundles.',
        '启用 TextMate 插件，在 Editor → TextMate Bundles 中添加 dist/jetbrains 目录。')],
    ['neovim', 'Neovim 0.11+', 'Tree-sitter', 'neovim',
      t('On macOS or Linux, add dist/neovim to the runtime path for highlighting and folding. Enable LSP with vim.lsp.enable(\'panda\').',
        "在 macOS 或 Linux 上，将 dist/neovim 加入运行时路径即可高亮和折叠代码。用 vim.lsp.enable('panda') 启用语言服务。")],
    ['zedindustries', 'Zed', 'Tree-sitter', 'zed',
      t('Build from a clean checkout. Select dist/zed in Install Dev Extension and keep the checkout in place.',
        '在干净的工作副本中构建，通过 Install Dev Extension 选择 dist/zed。安装后请保留原仓库路径。')],
  ]
  const sections = [
    ['editors', t('Editors', '编辑器'), t('Setup instructions', '配置说明'), setup, [
      t('Build extensions from the [tooling repository](' + tooling + ') with Node.js 24, npm and a C compiler. Run these commands once in the repository, then build the extension for your editor.',
        '编辑器扩展需要从[工具仓库](' + tooling + ')构建。准备好 Node.js 24、npm 和 C 编译器，在仓库根目录完成以下准备，再运行对应编辑器的构建命令。'),
      ['npm ci', 'npm run setup', 'npm run verify'],
      ...editors.map(([mark, name, syntax, build, detail]) => ({ mark, name, syntax, build, detail })),
      t('VS Code and Neovim can start `panda lsp --stdio` in trusted projects. Install the compiler separately and match the version in `language.json`. Syntax highlighting works without the server.',
        'VS Code 和 Neovim 可在可信项目中启动 `panda lsp --stdio`。请单独安装编译器，并核对版本是否与 `language.json` 一致。只用语法高亮时，无需启动语言服务。'),
    ]],
    ['cli', t('Command line', '命令行'), t('Install Panda', '安装 Panda'), home + 'docs/projects/#install', [
      t('Create a project named `garden`. The sample computes the square of 12 and prints `144`.',
        '创建 `garden` 项目并运行示例。程序计算 12 的平方，输出 `144`。'),
      ['panda init garden', 'cd garden', 'panda run --locked'],
      t('Preview formatting changes, lint the code, run tests and build a WebAssembly module.',
        '预览格式调整，检查代码风格，运行测试，最后构建 WebAssembly 模块。'),
      ['panda fmt --dry-run', 'panda lint', 'panda test', 'panda build --locked --target wasm -o garden.wasm'],
    ]],
    ['agents', t('Tools for agents', '智能体工具'), t('Agent guide', '智能体指南'), home + 'docs/agents/', [
      t('Before editing `garden`, save a copy in `../baseline`. Ask the local compiler for the contract of `Array.get` and find which callers and tests depend on `square`.',
        '修改 `garden` 前，先把项目另存一份到 `../baseline`。让智能体向本地编译器查询 `Array.get` 的契约，并找出修改 `square` 会影响哪些调用方和测试。'),
      ['panda capabilities Array.get --json', 'panda inspect square --impact --json'],
      t('After editing, read the diagnostics and preview suggested fixes. Review the edits before applying them.',
        '写完代码后，读取诊断并预览编译器建议的修复。确认修改内容后再应用。'),
      ['panda check --json', 'panda fix --dry-run --json'],
      t('Compare public contracts with the saved copy, then check, lint and test the locked project. If `checked` is `false`, the comparison is incomplete.',
        '对照原项目检查公开契约的变化，再按锁文件完成检查、静态分析和测试。若 `checked` 为 `false`，说明对比尚未完成。'),
      ['panda diff ../baseline --json', 'panda verify --json'],
    ]],
    ['bamboo', 'Bamboo', t('Package guide', '包管理指南'), home + 'docs/projects/#package', [
      t('Use `panda pkg` to manage local and Git dependencies. In `garden`, create a sibling library and add it by path.',
        '用 `panda pkg` 管理本地依赖和 Git 依赖。在 `garden` 目录中创建一个同级库，再按路径添加依赖。'),
      ['panda init ../garden_lib --lib', 'panda pkg add garden_lib --path ../garden_lib', 'panda pkg fetch --locked'],
      t('Commit `Panda.toml` and `Panda.lock` together. Pin Git dependencies to a commit with `--rev`.',
        '将 `Panda.toml` 和 `Panda.lock` 一起提交。使用 Git 依赖时，用 `--rev` 指定提交。'),
    ]],
    ['integrations', t('Language support', '语言集成'), t('Editor guide', '编辑器指南'), home + 'docs/editor/', [
      t('**TextMate and Shiki** · VS Code and JetBrains share a TextMate grammar. This site uses the same grammar with Shiki to highlight Panda code.',
        '**TextMate 与 Shiki** · VS Code 和 JetBrains 共用一套 TextMate 语法。官网用 Shiki 加载这套语法，为 Panda 代码着色。'),
      t('**Tree-sitter** · The Panda parser produces syntax trees. Queries select the tokens to highlight and the regions to fold.',
        '**Tree-sitter** · Panda 解析器生成语法树，编辑器通过查询语法树确定高亮和折叠范围。'),
      t('**LSP** · The compiler supplies diagnostics, hover information and member completion. Pierre Highlights integration is in development.',
        '**LSP** · 编译器提供诊断、悬停提示和成员补全。Pierre Highlights 集成仍在开发中。'),
    ]],
  ]
  const copy = t('Copy commands', '复制命令')
  const snippet = lines => `<div class="commands"><pre role="region" tabindex="0" aria-label="${t('Terminal', '终端')}"><code>${lines.join('\n')}</code></pre><button type="button" aria-label="${copy}" title="${copy}">${icon('copy')}${icon('check')}</button></div>`
  const inline = text => marked.parseInline(text)
  function block(item) {
    if (typeof item === 'string') return '<p>' + inline(item) + '</p>'
    if (Array.isArray(item)) return snippet(item)
    return `<div class="editor-row"><div><img width="30" height="30" alt="" src="/assets/${item.mark}.svg"><h3>${item.name}</h3><small>${item.syntax}</small></div>
      <p>${item.detail}</p>${snippet(['npm run ' + item.build])}</div>`
  }
  const main = `<main class="wrap workbench" id="tools">
    <h1>${title}</h1><p>${description}</p>
    <div class="jumps">${sections.map(([id, label]) => `<a href="#${id}">${label}</a>`).join('')}</div>
    ${sections.map(([id, label, link, url, body], i) => `<section id="${id}">
      <div><span class="number">0${i + 1}</span><h2>${id === 'bamboo' ? '<img src="/assets/brand/bamboo.svg" width="42" height="42" alt="">' : ''}${label}</h2>
      <a href="${url}">${link} ${icon('arrow')}</a></div>
      <div>${body.map(block).join('')}</div></section>`).join('')}
    <div role="status" class="copy-status"></div>
  </main>`
  const md = ['# ' + title, description, ...sections.flatMap(([, label, link, url, body]) => [
    '## ' + label,
    ...body.map(item => {
      if (typeof item === 'string') return item
      if (Array.isArray(item)) return ['```sh', ...item, '```'].join('\n')
      return '### ' + item.name + ' · ' + item.syntax + '\n\n`npm run ' + item.build + '`\n\n' + item.detail
    }),
    '[' + link + '](' + (url.startsWith('/') ? base : '') + url + ')',
  ]), '[MIT](' + base + '/LICENSE.txt)', ''].join('\n\n')
  return projectPage({ base, zh, version, section: 'tools', script: 'tools', title, description, main, md })
}

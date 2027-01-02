<h1>
  <a href="https://dotpanda.dev/zh-Hans/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/panda-prime/panda/main/docs/brand/panda-dark.svg">
      <img src="https://raw.githubusercontent.com/panda-prime/panda/main/docs/brand/panda.svg" width="244" alt="Panda">
    </picture>
  </a>
</h1>

[English](README.md) · **简体中文**

本仓库包含 **Panda 官网**的源代码。访问官网的[英文版](https://dotpanda.dev/)或[简体中文版](https://dotpanda.dev/zh-Hans/)。

官网使用 Astro、TypeScript 和 Tailwind CSS 生成静态 HTML。构建环境为 Node.js 24 和 npm，同时生成中英文 Markdown 和搜索索引。浏览器中的示例通过 WebAssembly 在本地运行。静态资源来自 `dist/` 目录。Inter 和 JetBrains Mono 字体的 SIL 开放字体许可证保存在 `public/assets/` 中。

[开发进展](https://dotpanda.dev/zh-Hans/progress/)跟踪编译器的 `main` 分支，各文档版本显示同一份开发数据。Worker 从 `panda-prime/panda` 的公开分支 `progress-data` 读取结果，通过 `/api/progress` 提供给看板。页面可见时每分钟检查一次更新，上游缓存可能造成延迟。报告标明提交和 Linux 工作流，跨平台发布记录另见 `/ecosystem.json`。

1.0 验收矩阵关联核心契约、规范文档与测试筛选词，分别记录 Linux 检查和对应提交的三平台验收。变更行覆盖率统计相对上一版或推送前新增、修改的可测代码行。API 对比采用每版最近通过验证的目录，涵盖接收者、签名、重载和契约变化。检查历史保留最近 30 次已完成的运行。

## 独立开发

```sh
npm ci
npm test
npm run preview
```

`npm test` 会先检查 Astro 和 TypeScript，然后构建网站，运行仓库中的 WebAssembly 模块，并检查链接、锚点、翻译、API 目录覆盖范围、示例文本、命令组、搜索索引和已记录的输入文件哈希值。这一步无需在本地检出编译器仓库。修改与编译器相关的输入后，必须重新通过编译器验证。

浏览器测试使用当前 `dist/` 目录中的构建产物。Playwright 会启动本地 Wrangler 服务。如果 Linux 缺少浏览器依赖的系统库，可在安装命令中加上 `--with-deps`。

```sh
npx playwright install --only-shell chromium webkit
npm run test:browser
```

浏览器测试会对比中英文各类页面的页头截图，测量导航、正文和页脚的位置与宽度，并检查搜索、版本链接、语言切换、手机菜单、主题记忆和在线示例。设置 `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome` 可使用本机安装的 Chrome。

设置 `PANDA_TEST_URL=https://dotpanda.dev` 可对线上官网运行同一组检查。测试会核对页面的脚本安全策略，加载第三方脚本会导致测试失败。浏览器拦截 Cloudflare 插入的统计脚本时，测试会单独记录。

### 布局与样式

`src/pages/` 中的页面共用 `src/layouts/Site.astro` 布局，以及 `src/components/` 中的导航、搜索和页脚组件。`src/lib/` 中的 TypeScript 模块提供页面数据。`src/styles/site.css` 定义 Tailwind 主题和全站容器 `wrap`。页头、各内容区和页脚左右对齐。桌面窗口从 `90rem` 增宽到 `105rem` 时，页面宽度由 `75rem` 逐渐增至 `90rem`。文档两侧的目录和代码区随之加宽，正文段落保留行长限制。

`npm run build` 通过 `scripts/build.js` 渲染 Astro 页面，生成 Markdown 和智能体文档，并打包各个独立版本。浏览器脚本位于 `public/`，从所在版本的目录加载。只有主站提供当前安装包。

## 编写文档

开发指南位于 `/docs/` 和 `/zh-Hans/docs/`，标准库参考位于 `/std/` 和 `/zh-Hans/std/`。两者都使用 `scripts/docs.js` 中的页面清单。每篇文章以标题和简介开头。中英文对应的二级标题应使用相同的 `{#stable-id}`。

| 源文件或目录 | 页面内容 |
| --- | --- |
| `public/capabilities.json` | 编译器版本、API 签名、效应、约束和语言清单 |
| `docs/symbols.json` | API 目录中每个符号的中英文说明 |
| `examples/demos/` | `{{demo:name}}` 和首页使用的示例程序，输入与预期输出记录在 `cases.json` 中 |
| `examples/guides/` | 指南示例程序、命令行命令组和预期的诊断字段 |
| `examples/std/` | 每个可调用项对应一个程序和一份 `.stdout` 文件或 HTTP `.body` 文件，通过 `{{api:prefix}}` 插入文档 |
| `examples/host.json` | 宿主示例所需的额外参数、权限、测试文件、标准输入和本机回环请求 |

用 `{{version}}`、`{{guide:name}}` 和 `{{commands:name}}` 在正文中引用编译器版本、程序及命令。翻译时复用已登记的程序，避免复制代码。构建过程会为中英文文章分别生成 `index.md`，并生成 `sitemap.xml` 和 `/std/examples.json`。面向智能体的 `llms.txt` 提供英文编程入门指南和主题索引，`llms-full.txt` 收录全部英文文章和编程实例。

更新 `Array.get` 示例时，编辑 `examples/std/array/get.panda` 和同目录下的 `get.stdout`。更新 `std.text.split` 时，使用同一根目录下的 `text/split`。全局函数放在 `prelude/` 下。函数名末尾的 `!` 在文件名中写作 `_mut`，`?` 写作 `_predicate`。

标准输出的预期结果包含末尾的换行符。HTTP 响应体须逐字节匹配。普通程序统一用 `panda run example.panda` 运行。宿主命令和对应的测试输入共用同一套测试数据。对外请求使用模拟响应。

## Cookbook 编程实例

[任务目录](examples/cookbook/index.json)维护分类顺序、稳定的任务标识、中英文标题和说明。构建时生成 `/cookbook/`、`/zh-Hans/cookbook/`、每个任务的 HTML 和 Markdown，以及供智能体读取的 `/cookbook/examples.json`。各新版本的文档都包含这些内容。

- 复用标准库示例时，只填对应的 `api` 符号。程序、宿主输入、命令和预期结果全部引用原有示例，只在原位置修改。
- 新任务的标识用小写字母和连字符，`see` 指向相关 API 或指南短名，宿主参数按需填入 `input`。文件名使用下划线。例如 `word-count` 使用 `examples/cookbook/word_count.panda` 和 `word_count.stdout`。HTTP 任务的 `.body` 保存精确响应正文。预期结果由作者独立编写。
- 用匹配的编译器运行 `PANDA=/编译器绝对路径/panda npm run verify:cookbook`。每个任务在独立目录内完成类型检查、静态分析、运行和输出比对。涉及文件创建和 HTTP 响应时，同时核对相应结果。HTTP 服务使用本机回环地址和临时端口。

`npm run verify:docs` 和 `npm run sync:compiler` 都会执行全部任务。独立的 `npm test` 校验生成内容和已记录的输入。修改示例后，通过完整的编译器同步检查更新验证记录。

## 使用编译器验证

将可信的本地仓库放在同一父目录下，目录名分别为 `panda`、`tooling` 和 `website`。安装 Node.js 24、npm、Python 3、Rust 和 C 编译器。验证所用的开发版编译器需要能导出语言元数据和解析后的标准库调用信息。

```sh
npm ci
(cd ../tooling && npm ci && npm run setup)
python3 ../panda/tools/check-docs.py
```

编译器仓库中的脚本会构建所选源码，用编译器的示例、SDK 和基准测试程序验证开发工具，再运行 `panda verify-docs`。报告保存在编译器仓库的 `target/docs-verification.json` 中，记录三个仓库的提交版本和工作区状态。若要使用已有的编译器或其他位置的开发工具，请指定绝对路径。

```sh
export PANDA=/absolute/path/to/panda
export PANDA_TOOLING=/absolute/path/to/tooling
npm run diff:compiler
npm run verify:docs
```

差异检查会报告签名、能力、词法单元等字段的变化，包括编译器版本号不变时发生的变化。只要存在差异，命令就会以状态码 1 退出。若确实要升级，请运行 `python3 ../panda/tools/check-docs.py --sync` 或 `npm run sync:compiler`。手动更新受影响的语法规则、翻译、源码和预期输出。审查自动生成的改动后，去掉 `--sync` 再次验证。

完整验证会在临时目录中对每个标准库示例执行静态分析和类型检查，然后运行程序。语言服务器会解析文档中的调用及其在源码中的位置范围。验证器查询该位置的悬停提示，并将其中的签名、能力、错误和约束与编译器目录逐项比对，覆盖接收者类型特化后的形式。

验证器还会重新构建 WebAssembly 模块，对比命令行和浏览器的输出，运行指南中的项目，检查故意触发的诊断，并用含有错误的测试数据检验验证器。工具不会根据实际运行结果重写预期输出或翻译。只有同步成功后才会刷新验证记录。独立的持续集成任务通过记录中的内容哈希值检测输入是否已经变化。

## 文档版本

独立构建会在根路径、`/next/` 和 `/v/<compiler>/` 提供当前预览版的英文及简体中文内容。每个版本都有独立的 HTML、Markdown、搜索数据、浏览器演示、API 目录、示例和智能体索引。共享的 `/versions.json` 记录编译器版本与路径的对应关系。默认版本为 `null` 表示尚未指定稳定版。

构建编译器候选版本时，脚本会从经过审查的官网提交重建指定的历史版本，并核对文件摘要。若要离线预览，请分别构建新旧两份官网工作副本，再到新版目录中运行 `node scripts/archives.js /path/to/previous/dist`。导入器根据 `archive-receipt.json` 校验目录树，遇到冲突会拒绝导入。`release/edition-upgrades.json` 记录 0.24.0 和 0.25.0 的原始摘要，以及统一 `/zh-Hans/` 链接和页面边距后的发布摘要。其他历史版本保持原样。只导入可信的历史构建产物。由于 `npm test` 会替换 `dist/`，请在测试结束后再导入。

## 生产部署

### 更新官网

完整克隆本仓库，安装 Node.js 24 和 npm。每次 CI 都会测试并打包包含历史文档的完整网站。工作流不会自动部署。发布时请使用 GitHub 上最新的 `main` 提交和已有的 Cloudflare 凭据，并确保工作区干净。

```sh
npm ci
npm run package:site
npm run deploy -- --dry-run
npm run deploy
```

`release/archives.json` 为每一版历史文档记录最终上线的官网提交和目录摘要。独立预览版和联合发布版都需要保留。推进预览版本前，从线上 `/site.json` 读取即将归档版本的 `website` 与对应的 `editions` 摘要，并核对重建结果。已迁移的历史版本同时校验 `release/edition-upgrades.json` 中的原始目录摘要和上线目录摘要。

独立预览版需要在通过严格验证的干净官网工作区中运行 `npm run package:site -- --pin-preview /path/to/docs-verification.json`。单独审核并提交 `release/preview.json`。其中记录了经过验证的三个源码提交和三份目录摘要，官网提交指向更新元数据之前的内容。

`/ecosystem.json` 保留跨平台验证记录。`/site.json` 记录当前官网提交、文档预览版、安装包、编程实例和历史版本。官网和编译器两种发布方式都先上传完整的 Worker 版本。上传前和切换流量前会核对主分支提交、线上基准、部署标识和历史文档摘要。包括开发进展页在内的所有官网更新均使用 `npm run deploy`。回滚时，请将撤销改动的提交合入主分支，再部署完整网站。

### macOS 安装包

中英文首页的下载按钮和安装脚本都指向 [Panda Releases](https://github.com/panda-prime/panda/releases) 中同一份经过 Apple 公证的安装包。点击版本号可查看发布说明。安装包适用于运行 macOS 13 或更高版本的 Apple 芯片 Mac。经管理员授权后，Panda 会安装到 `/Library/Panda`，供所有用户使用。

```sh
curl -fsSL https://dotpanda.dev/install.sh | sh
```

如需仅校验文件摘要、签名团队和 Gatekeeper 评估结果，可运行以下命令。

```sh
curl -fsSL https://dotpanda.dev/install.sh | sh -s -- --verify-only
```

发布新版本后，核对 GitHub 上的安装包和 SHA-256 文件，在 `release/macos/release.json` 中记录版本号、字节数、签名团队和摘要。在 `release/macos/compatibility.json` 中记录该安装包无法运行的编程实例。

### 发布编译器

修改与编译器相关的输入后，需要通过[编译器工作流](https://github.com/panda-prime/panda/actions/workflows/ci.yml) 生成新的、已验证的候选版本。候选版本有独立的跨平台检查流程。

检出彼此匹配的编译器和官网提交，确保两个工作区都没有未提交的改动，且 `panda` 与本仓库位于同一父目录下。从成功通过编译器工作流的运行记录中下载可信的候选产物，并完整解压。根目录应包含 `evidence/`、`editors/`、`kits/` 和 `site/`。部署前先在本地验证。

```sh
npm run deploy -- /path/to/candidate --dry-run
npm run deploy -- /path/to/candidate
```

候选产物必须对应最新的官网主分支提交，保留已发布的归档和网站栏目。部署脚本核对源码提交、所有开发包的摘要和待部署文件，将验证通过的 `site/` 与独立的官网部署清单一起上传。单机演练必须同时使用 `--local` 和 `--dry-run`。

若官网在联合验收后又有更新，`npm run deploy -- /path/to/candidate --current-site` 可将当前布局、安装包和已验收的发布记录一同上线。追加 `--dry-run` 可预演。候选包必须通过三平台验收。编译器工作区应检出验收时的提交并保持干净，官网当前分支的历史中应包含验收时的官网提交。`release/ecosystem.json` 必须与候选包一致，安装包与编译器的版本必须相同。验收时官网记录的上一版发布清单必须与线上一致。上传前会完整构建官网，核对编译器输入、API 目录、编程实例和历史版本。

直接部署候选包时，发布后将验证过的 `site/ecosystem.json` 复制到 `release/ecosystem.json`。根据对应编译器提交中的 `.github/ecosystem.json` 更新 `release/archives.json`，移除过期的预览版记录。下次独立部署前运行官网打包检查。

`yangpan.com` 区域中的 Cloudflare Single Redirect 规则会将发往 `panda.yangpan.com` 的 HTTP 和 HTTPS 请求以 308 状态码重定向到 `https://dotpanda.dev`，保留路径和查询字符串。旧域名使用开启代理的 DNS 记录，没有绑定 Worker。

## 许可证

官网代码、文档和示例采用 [MIT 许可证](LICENSE)，也可在官网查看[纯文本版本](https://dotpanda.dev/LICENSE.txt)。网站插画和品牌标识不在此授权范围内。GitHub 图标来自 [Octicons](https://github.com/primer/octicons)，采用 [MIT 许可证](public/assets/octicons-LICENSE.txt)。[Inter](public/assets/inter-LICENSE.txt) 和 [JetBrains Mono](public/assets/jetbrains-mono-LICENSE.txt) 字体保留各自的许可证。

编辑器图标来自 [Simple Icons](https://github.com/simple-icons/simple-icons)（CC0 1.0）。

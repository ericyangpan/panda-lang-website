import { brand, icons } from './brand.js'
import { icon } from './icons.js'
import { chinese, english, github } from './content.js'

export const repositoryLink = `<a class="github-link" href="${github}" aria-label="GitHub" title="GitHub · panda-prime/panda"><span aria-hidden="true"></span></a>`

export function siteFooter(zh, isHome = false) {
  const home = zh ? '/zh/' : '/'
  const t = zh ? chinese : english
  return `<footer class="wrap">
    ${brand(isHome ? '#overview' : home)}
    <div class="project-links">
      <a href="${home}about/">${zh ? '关于' : 'About'}</a>
      <a href="${home}progress/">${zh ? '开发进展' : 'Development'}</a>
      <a href="/LICENSE.txt" rel="license">${zh ? 'MIT 许可证' : 'MIT License'}</a>
    </div>
    <div class="footer-actions">
      <a href="#overview">${t.top} ${icon('arrow')}</a>
      <button type="button" disabled id="theme" aria-label="${t.theme}" aria-pressed="false">${icon('moon')}${icon('sun')}</button>
    </div>
  </footer>`
}

export function languageSwitch(zh, path = '') {
  const label = (zh ? chinese : english).switch
  return `<a class="locale" href="${zh ? '/' : '/zh/'}${path}" hreflang="${zh ? 'en' : 'zh-Hans'}" aria-label="${label}" title="${label}">${icon('languages')}</a>`
}

export function versionChooser(version, path, zh) {
  const label = zh ? '选择版本' : 'Choose version'
  const preview = zh ? '预览版' : 'Preview'
  // The preview may outlive a page in this snapshot. Only its home is permanent.
  return `<div class="versions" data-version="${version}">
    <button type="button" popovertarget="version-list" aria-label="${label}, v${version} ${preview}"><code>v${version}</code> <span>${preview}</span></button>
    <ul id="version-list" popover="auto" aria-label="${label}">
      <li><a data-version-link href="/next/${zh ? 'zh/' : ''}">${zh ? '最新预览版首页' : 'Latest preview home'}</a></li>
      <li><a data-version-link href="/v/${version}${path}"><code>v${version}</code> ${zh ? '固定版本' : 'Pinned version'}</a></li>
    </ul>
  </div>`
}

export function pageTemplate({ base, pages, i, zh, version, renderPage }) {
  const t = zh ? chinese : english
  const local = (en, cn) => (zh ? cn : en)
  const page = pages[i]
  const home = local('/', '/zh/')
  const docs = local('Docs', '开发文档')
  const library = local('Standard library', '标准库')
  const cookbook = local('Cookbook', '编程实例')
  const section = page.cookbook ? cookbook : page.library ? library : docs
  const links = [['docs', docs], ['std', library], ['cookbook', cookbook], ['tools', local('Tools', '开发工具')]]
    .map(([slug, label]) =>
      `<a href="${home}${slug}/"${section === label ? ' aria-current="true"' : ''}>${label}</a>`,
    ).join('')
  const search = local('Search docs', '搜索文档')
  const toc = local('On this page', '本页内容')
  const close = local('Close', '关闭')
  const title =
    page.path === 'cookbook/' ? page.title : page.title === section
      ? section + ' · Panda'
      : page.title + ' · Panda ' + section
  const chapters = page.sections
    .filter((s) => !s.isApi)
    .map((s) => `<a href="#${s.id}">${s.label}</a>`)
    .join('')
  const side = pages
    .map((item, n) => {
      const group =
        item.group !== pages[n - 1]?.group ? `<p>${item.group}</p>` : ''
      return (
        group +
        `<a href="${item.url}" ${n === i ? 'aria-current="page"' : ''}>${item.title}</a>`
      )
    })
    .join('')
  function step(offset, label) {
    const item = pages[i + offset]
    return item
      ? `<a href="${item.url}"><small>${label}</small>${item.title}</a>`
      : '<span></span>'
  }
  return `<!doctype html>
<html lang="${local('en', 'zh-Hans')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${page.intro.replaceAll('"', '&quot;').replaceAll(String.fromCharCode(96), '')}">
<link rel="canonical" href="${base + page.url}">
<link rel="alternate" hreflang="en" href="${base}/${page.path}">
<link rel="alternate" hreflang="zh-Hans" href="${base}/zh/${page.path}">
<link rel="alternate" type="text/markdown" href="${page.url}index.md">
${icons}
<link rel="preload" href="/assets/inter.woff2" as="font" type="font/woff2" crossorigin>
<script src="/theme.js"></script>
<link rel="stylesheet" href="/style.css">
<link rel="stylesheet" href="/docs.css">
<script type="module" src="/docs.js"></script>
</head>
<body id="overview" class="documentation" data-root="${home}docs/" data-failed="${t.failed}" data-copied="${t.copied}">
<a class="skip" href="#content">${local('Skip to content', '跳到正文')}</a>
<header>
  <div class="docs-bar">
    ${brand(home)}
    <div class="docs-home">${links}</div>
    <button class="find-docs" aria-label="${search}" aria-haspopup="dialog">${icon('search')}<span>${search}</span><kbd>⌘ K</kbd></button>
    <div class="tools">
      ${versionChooser(version, page.url, zh)}
      ${languageSwitch(zh, page.path)}
      ${repositoryLink}
    </div>
  </div>
</header>
<div class="doc-layout">
  <details class="directory" open>
    <summary>${icon('menu')}${page.cookbook ? local('Browse recipes', '实例目录') : page.library ? local('Browse library', '标准库目录') : local('Browse docs', '文档目录')}</summary>
    <div class="mobile-sections">${links}</div>
    <div class="tree" role="navigation" aria-label="${section}">${side}</div>
  </details>
  <main id="content"${page.path === 'cookbook/' ? ' class="recipe-index"' : ''}>
    <div class="crumb">${icon('book')}${page.group}</div>
    <h1>${page.title}</h1>
    <details class="mobile-toc"><summary>${toc}${icon('plus')}</summary>${chapters}</details>
    <div class="prose">${renderPage(page, t)}</div>
    <div class="doc-resources">
      <a href="${page.url}index.md">${icon('file')}Markdown</a>
      ${page.cookbook ? `<a href="/cookbook/examples.json">${local('All tasks · JSON', '所有任务 · JSON')}</a>` : ''}
      <a href="/llms.txt">llms.txt</a>
      <a href="/LICENSE.txt" rel="license">MIT</a>
    </div>
    <div class="pager">${step(-1, local('← Previous', '← 上一页'))}${step(1, local('Next →', '下一页 →'))}</div>
  </main>
  <aside>
    <strong>${toc}</strong>
    <div class="outline">${chapters}</div>
    <a href="${page.url}index.md">${icon('file')}${local('View Markdown', '查看 Markdown')}</a>
    ${page.cookbook ? `<a href="/cookbook/examples.json">${icon('code')}${local('All tasks · JSON', '所有任务 · JSON')}</a>` : ''}
    <a href="/llms.txt">${icon('code')}llms.txt</a>
    <small>v${version} · ${t.status} · <a href="/LICENSE.txt" rel="license">MIT</a></small>
  </aside>
</div>
${siteFooter(zh)}
<dialog aria-label="${search}" closedby="any">
  <form method="dialog">
    ${icon('search')}<input type="text" role="searchbox" inputmode="search" autofocus autocomplete="off" aria-label="${search}" placeholder="${search}">
    <button aria-label="${close}">${icon('close')}</button>
  </form>
  <p role="status"></p><div class="results"></div>
</dialog>
</body></html>`
}

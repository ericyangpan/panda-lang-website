import { macInstaller, macActions } from './mac-install.js'
import { brand, buildBrandAssets, icons, wordmark } from './brand.js'
import { writeArchiveReceipt } from './archives.js'
import { catalog, program } from './examples.js'
import { copyFileSync, cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { english, chinese } from './content.js'
import { highlight } from './highlight.js'
import { buildDocs } from './docs.js'
import { buildEditions } from './editions.js'
import { languageSwitch, repositoryLink, siteFooter, versionChooser } from './docs-template.js'
import { icon } from './icons.js'

const base = 'https://dotpanda.dev'
const sections = ['overview', 'examples', 'guide', 'faq']
const programs = ['hello', 'square', 'loop']

function render(t, zh, installer) {
  const lang = zh ? 'zh-Hans' : 'en'
  const link = zh ? '/zh/' : '/'
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t.title}</title>
<meta name="description" content="${t.intro}">
<link rel="canonical" href="${base}${link}">
<link rel="alternate" hreflang="en" href="${base}/">
<link rel="alternate" hreflang="zh-Hans" href="${base}/zh/">
<meta property="og:title" content="${t.title}">
<meta property="og:description" content="${t.intro}">
<meta property="og:image" content="${base}/assets/brand/panda-1024.png">
<meta property="og:url" content="${base}${link}">
${icons}
<link rel="preload" href="/assets/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="modulepreload" href="/app.js">
<link rel="modulepreload" href="/runtime.js">
<script src="/theme.js"></script>
<link rel="stylesheet" href="/style.css">
<script type="module" src="/app.js"></script>${installer ? '\n<link rel="stylesheet" href="/install.css">\n<script type="module" src="/install.js"></script>' : ''}
</head>
<body id="overview">
<header>
  <div class="wrap bar">
    ${brand('#overview')}
    <nav id="navigation">${sections.slice(1).map((id, i) => `<a href="#${id}">${t.nav[i + 1]}</a>`).join('')}<a href="${link}docs/">${zh ? '开发文档' : 'Docs'}</a><a href="${link}std/">${zh ? '标准库' : 'Standard library'}</a><a href="${link}cookbook/">${zh ? '编程实例' : 'Cookbook'}</a></nav>
    <div class="tools">
      ${versionChooser(catalog.compiler, link, zh)}
      ${languageSwitch(zh)}
      ${repositoryLink}
      <button disabled id="menu" aria-label="${zh ? '菜单' : 'Menu'}" aria-controls="navigation" aria-expanded="false">${icon('menu')}</button>
    </div>
  </div>
</header>
<main>
  <section class="hero wrap">
    <div class="intro">
      <h1 aria-label="Panda">${wordmark}</h1>
      <p>${t.intro}</p>
      ${installer ? macActions(installer, t, zh) : `<div class="actions">
        <a class="primary" href="#examples">${t.try} ${icon('arrow')}</a>
        <a class="secondary" href="${link}docs/">${icon('book')} ${zh ? '阅读文档' : 'Read the docs'}</a>
      </div>
      <div class="version"><span>v${catalog.compiler}</span> ${t.status}</div>`}
    </div>
    <div class="art mesh" role="img" aria-label="${zh ? '竹林前，一只熊猫正用笔记本电脑写代码，右半身的毛发逐渐变成多边形切面和三维线框。' : 'A panda codes on a laptop in front of bamboo. Its fur gives way to polygonal faces and a 3D wireframe on the right.'}"><span class="bamboo"></span></div>
  </section>

  <section id="examples" class="wrap" aria-label="${t.nav[1]}">
    <div class="editor">
      <div class="toolbar">
        <div class="lights" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="files" role="group" aria-label="${t.choose}">
          ${programs.map((name, i) => `<button disabled data-file="${name}" aria-pressed="${!i}">${icon('code')}${name}.panda</button>`).join('')}
        </div>
        <button disabled id="copy" aria-label="${t.copy}" title="${t.copy}" data-feedback="${t.copied}">${icon('copy')}${icon('check')}</button>
        <button disabled id="run" type="submit" form="demo">${icon('play')}${t.run}</button>
      </div>
      <form id="demo">
        ${programs
          .map((name, i) => {
            const code = program('demos', name).trimEnd()
            return `<pre role="region" id="${name}" tabindex="0" aria-label="${name}.panda" ${i ? 'hidden' : ''}><code>${code
              .split('\n')
              .map((line) => `<span class="line">${highlight(line)}</span>`)
              .join('\n')}</code></pre>`
          })
          .join('')}
        <div class="console">
          <label>${t.input}<input id="input" maxlength="80" value="Panda" autocomplete="off"></label>
          <div class="output-title">${icon('terminal')}${t.output}</div>
          <output data-ready="${t.ready}" data-error="${t.failed}">${t.ready}</output>
        </div>
      </form>
    </div>
    ${t.notes.map((text, i) => `<p class="note" ${i ? 'hidden' : ''}>${text}</p>`).join('')}
  </section>
  <section id="guide" class="wrap">
    <h2>${t.guide}</h2>
    <div class="lessons">
      ${t.lessons
        .map(
          ([title, code, description], i) => `<article>
        <h3><span>0${i + 1}</span>${title}</h3>
        <code>${highlight(code)}</code><p>${description}</p>
      </article>`,
        )
        .join('')}
    </div>
  </section>
  <section id="faq" class="wrap">
    <h2>${t.nav[3]}</h2>
    <div>${t.faq.map(([q, a]) => `<details><summary>${q}${icon('plus')}</summary><p>${a}</p></details>`).join('')}</div>
  </section>
</main>
${siteFooter(zh, true)}
</body>
</html>`
}

rmSync('dist', { recursive: true, force: true })
cpSync('public', 'dist', { recursive: true })
buildBrandAssets()
copyFileSync('LICENSE', 'dist/LICENSE.txt')
mkdirSync('dist/zh')
function homePages(installer) {
  writeFileSync('dist/index.html', render(english, false, installer))
  writeFileSync('dist/zh/index.html', render(chinese, true, installer))
}
homePages()
buildDocs(base)
buildEditions(base, catalog.compiler)
writeArchiveReceipt('dist')
// Keep the site-wide installer out of the versioned documentation.
homePages(macInstaller('dist'))

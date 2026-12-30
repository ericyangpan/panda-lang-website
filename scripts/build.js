import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { english, chinese } from './content.js'
import { icon } from './icons.js'

const base = 'https://panda.yangpan.com'
const sections = ['overview', 'examples', 'guide', 'faq']
const programs = ['hello', 'square', 'loop']

function highlight(source) {
  return source
    .split(/("[^"]*"|\b\w+\b)/g)
    .map((token) => {
      let kind
      if (/^(use|fn|uses|fails|do|try|let|for|in|match)$/.test(token))
        kind = 'keyword'
      else if (/^[A-Z]/.test(token)) kind = 'type'
      else if (/^"/.test(token)) kind = 'string'
      else if (/^\d/.test(token)) kind = 'number'
      else if (/^(main|square|print|read_stdin|concat)$/.test(token))
        kind = 'function'
      const safe = token.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
      return kind ? `<span class="${kind}">${safe}</span>` : safe
    })
    .join('')
}

const brand = `<a class="brand" href="#overview"><span class="brand-mark" aria-hidden="true">🐼</span>Panda</a>`

function render(t, zh) {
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
<meta property="og:image" content="${base}/assets/panda.webp">
<meta property="og:url" content="${base}${link}">
<link rel="icon" type="image/svg+xml" href="/assets/panda-emoji.svg">
<link rel="preload" href="/assets/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="modulepreload" href="/app.js">
<link rel="modulepreload" href="/runtime.js">
<script src="/theme.js"></script>
<link rel="stylesheet" href="/style.css">
<script type="module" src="/app.js"></script>
</head>
<body id="overview">
<header>
  <div class="wrap bar">
    ${brand}
    <nav id="navigation">${sections.map((id, i) => `<a href="#${id}">${t.nav[i]}</a>`).join('')}</nav>
    <div class="tools">
      <a class="locale" href="${zh ? '/' : '/zh/'}" lang="${zh ? 'en' : 'zh-Hans'}">${icon('globe')}${t.switch}</a>
      <button disabled id="theme" aria-label="${t.theme}" aria-pressed="false">${icon('moon')}${icon('sun')}</button>
      <button disabled id="menu" aria-label="${zh ? '菜单' : 'Menu'}" aria-controls="navigation" aria-expanded="false">${icon('menu')}</button>
    </div>
  </div>
</header>
<main>
  <section class="hero wrap">
    <div class="intro">
      <h1>Panda<span>.</span></h1>
      <p>${t.intro}</p>
      <div class="actions">
        <a class="primary" href="#examples">${t.try} ${icon('arrow')}</a>
        <a class="secondary" href="#guide">${icon('book')} ${t.guide}</a>
      </div>
      <div class="version"><span>v0.22.0</span> ${t.status}</div>
    </div>
    <img class="art" width="1536" height="1024" src="/assets/panda.webp" fetchpriority="high" alt="">
  </section>

  <section id="examples" class="wrap" aria-label="${t.nav[1]}">
    <div class="editor">
      <div class="toolbar">
        <div class="lights" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="files" role="group" aria-label="${t.choose}">
          ${programs.map((name, i) => `<button disabled data-file="${name}" aria-pressed="${!i}">${icon('code')}${name}.pnd</button>`).join('')}
        </div>
        <button disabled id="copy" aria-label="${t.copy}" title="${t.copy}" data-feedback="${t.copied}">${icon('copy')}${icon('check')}</button>
        <button disabled id="run" type="submit" form="demo">${icon('play')}${t.run}</button>
      </div>
      <form id="demo">
        ${programs
          .map((name, i) => {
            const code = readFileSync(
              'examples/' + name + '.pnd',
              'utf8',
            ).trimEnd()
            return `<pre id="${name}" tabindex="0" aria-label="${name}.pnd" ${i ? 'hidden' : ''}><code>${code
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
<footer class="wrap">${brand}<a href="#overview">${t.top} ${icon('arrow')}</a></footer>
</body>
</html>`
}

rmSync('dist', { recursive: true, force: true })
cpSync('public', 'dist', { recursive: true })
mkdirSync('dist/zh')
writeFileSync('dist/index.html', render(english, false))
writeFileSync('dist/zh/index.html', render(chinese, true))

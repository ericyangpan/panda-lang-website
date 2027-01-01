import { readFileSync } from 'node:fs'
import { brand, icons } from './brand.js'
import { languageSwitch, versionChooser } from './docs-template.js'
import { chinese, english } from './content.js'
import { program } from './examples.js'
import { highlight } from './highlight.js'
import { icon } from './icons.js'

const assets = '/assets/brand/'
const palette = JSON.parse(readFileSync('public' + assets + 'palette.json', 'utf8'))
const colors = [
  ['vermilion', '朱', 'Vermilion Red'],
  ['bamboo', '竹', 'Bamboo Green'],
  ['ink', '墨', 'Ink Black'],
  ['paper', '纸', 'Paper White'],
]

export function designPage(base, zh, version) {
  const t = zh ? chinese : english
  const local = (en, cn) => zh ? cn : en
  const home = zh ? '/zh/' : '/'
  const url = home + 'design/'
  const title = local('Design system', '设计系统')
  const motto = local('Written by agents. Read by people.', '墨以成文，朱以助读。')
  const family = local('Marks and wordmarks', '图标与字标')
  const color = local('Color', '色彩')
  const type = local('Typography', '字体')
  const notice = local('The MIT license for the site code does not cover the artwork or brand marks.',
    '网站代码采用 MIT 许可证，插画和品牌标识不在授权范围内。')
  const pairing = local(
    'Use Panda beside or below the icon. The red dot belongs to the icon. When the wordmark stands alone, use .Panda.',
    '图标与字标横排或竖排时，只保留图标里的朱点。字标单独使用时，写作 .Panda。',
  )
  const products = [
    ['Panda', 'panda', local('Programming language', '编程语言')],
    ['Bamboo', 'bamboo', local('Package manager', '包管理器')],
  ]
  const download = (file, label) => `<a href="${assets}${file}" download>${label}</a>`
  const logo = ([name, mark, role]) => `<div class="product">
    <img src="${assets}${mark}.svg" width="504" height="504" alt="">
    <h3>
      <img src="${assets}${mark}-ink.svg" class="on-paper" alt="${name}" height="99">
      <img src="${assets}${mark}-paper.svg" class="on-ink" alt="${name}" height="99">
    </h3>
    <p>${role}</p>
    <div class="downloads">${download(mark + '.svg', local('Icon SVG', '图标 SVG'))}
      ${download(mark + '-1024.png', 'PNG')}
      ${download(mark + '-ink.svg', local('Ink wordmark', '墨黑字标'))}
      ${download(mark + '-paper.svg', local('Paper wordmark', '纸白字标'))}</div>
  </div>`
  const code = program('demos', 'square').split('\n').slice(0, 4).map(highlight).join('\n')
  const html = `<!doctype html>
<html lang="${local('en', 'zh-Hans')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Panda</title>
<meta name="description" content="${local('Panda and Bamboo logos, color palette and typography.', 'Panda 和 Bamboo 的图标、字标、色彩与字体。')}">
<link rel="canonical" href="${base}${url}">
<link rel="alternate" hreflang="en" href="${base}/design/">
<link rel="alternate" hreflang="zh-Hans" href="${base}/zh/design/">
${icons}
<script src="/theme.js"></script>
<link rel="stylesheet" href="/style.css">
<link rel="stylesheet" href="/design.css">
<script type="module" src="/design.js"></script>
</head>
<body>
<header>
  <div class="wrap bar">
    ${brand(home)}
    <div class="tools">
      ${versionChooser(version, url, zh)}
      ${languageSwitch(zh, 'design/')}
      <button disabled id="theme" aria-label="${t.theme}" aria-pressed="false">${icon('moon')}${icon('sun')}</button>
    </div>
  </div>
</header>
<main id="design">
  <div class="cover">
    <div class="wrap">
      <div class="caption"><h1>${title}</h1><span>Panda Prime</span></div>
      <img src="${assets}dotpanda-paper.svg" width="400" height="99" alt=".Panda">
      <p>${motto}</p>
    </div>
  </div>
  <section class="wrap" id="marks">
    <h2><small>01</small>${family}</h2>
    <div class="products">${products.map(logo).join('')}</div>
    <p class="guidance">${pairing}</p>
    <div class="downloads standalone">
      <span>${local('Standalone .Panda', '独立字标 .Panda')}</span>
      ${download('dotpanda-ink.svg', local('Ink SVG', '墨黑 SVG'))}
      ${download('dotpanda-paper.svg', local('Paper SVG', '纸白 SVG'))}
    </div>
    <div class="sizes">${[64, 32, 24, 16].map(size => `<div>
      ${products.map(([name, mark]) => `<img src="${assets}${mark}.svg" width="${size}" height="${size}" alt="${name}">`).join('')}
      <span>${size} px</span></div>`).join('')}</div>
  </section>
  <section class="wrap" id="color">
    <h2><small>02</small>${color}</h2>
    <div class="swatches">${colors.map(([key, han, en]) => `<div class="color-${key}">
      <strong lang="zh-Hans">${han}</strong><span lang="en">${en}</span><code>${palette[key]}</code>
    </div>`).join('')}</div>
    <div class="tokens"><p>${local('Ink and paper form the reading surface. Vermilion marks a point of interest. Green identifies Bamboo.',
      '纸白为底，墨黑排文，朱红标注重点，竹绿标识 Bamboo。')}</p>
      <div class="downloads">${download('panda.css', local('CSS variables', 'CSS 变量'))} ${download('palette.json', 'JSON')}</div>
    </div>
  </section>
  <section class="wrap" id="type">
    <h2><small>03</small>${type}</h2>
    <div class="specimen"><span>Songti SC</span><p lang="zh-Hans">墨以成文，朱以助读。</p></div>
    <div class="specimen"><span>Helvetica Neue</span><p lang="en">Written by agents. Read by people.</p></div>
    <div class="specimen"><span>Hiragino Sans GB</span><p lang="zh-Hans">由智能体编写，供人阅读。</p></div>
    <div class="sample">
      <div class="caption"><span>Menlo</span><code>square.panda</code></div>
      <div class="program"><pre role="region" aria-label="square.panda" tabindex="0"><code>${code}</code></pre>
        <div><strong>${local('Failure condition', '失败条件')}</strong>
          <p>${local('The square can exceed the range of Int.', '计算平方时，结果可能超出整数的取值范围。')}</p></div>
      </div>
    </div>
    <p class="guidance">${local('The wordmarks are custom drawings. Text uses available system fonts, with Inter and JetBrains Mono as web fallbacks.',
      '字标为独立绘制的矢量图形。正文优先使用系统字体，西文与代码的备用字体为 Inter 和 JetBrains Mono。')}</p>
  </section>
</main>
<footer class="wrap">
  ${brand(home)}
  <div><a href="/LICENSE.txt" rel="license">MIT</a> · ${notice}</div>
  <a href="#design">${t.top} ${icon('arrow')}</a>
</footer>
</body>
</html>`
  const md = [
    '# ' + title, motto, '## ' + family,
    ...products.map(([name, mark, role]) =>
      `${name} · ${role} — [SVG](${base}${assets}${mark}.svg) · [PNG](${base}${assets}${mark}-1024.png) · [Ink](${base}${assets}${mark}-ink.svg) · [Paper](${base}${assets}${mark}-paper.svg)`),
    pairing,
    `.Panda · [Ink](${base}${assets}dotpanda-ink.svg) · [Paper](${base}${assets}dotpanda-paper.svg)`,
    '## ' + color,
    ...colors.map(([key, han, en]) => han + ' · ' + en + ' ' + palette[key]),
    `[CSS](${base}${assets}panda.css) · [JSON](${base}${assets}palette.json)`,
    '## ' + type, 'Songti SC · Helvetica Neue · Hiragino Sans GB · Menlo',
    `[MIT](${base}/LICENSE.txt) · ${notice}`,
  ].join('\n\n') + '\n'
  return { url, title, html, md }
}

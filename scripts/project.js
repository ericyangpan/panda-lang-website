import { brand, icons } from './brand.js'
import { languageSwitch, repositoryLink, siteFooter, versionChooser } from './docs-template.js'

export function projectPage({ base, zh, version, section, script = "project", title, description, main, md }) {
  const home = zh ? '/zh/' : '/'
  const path = section + '/'
  const url = home + path
  const html = `<!doctype html>
<html lang="${zh ? 'zh-Hans' : 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Panda</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${base}${url}">
<link rel="alternate" hreflang="en" href="${base}/${path}">
<link rel="alternate" hreflang="zh-Hans" href="${base}/zh/${path}">
${icons}
<script src="/theme.js"></script>
<link rel="stylesheet" href="/style.css">
<link rel="stylesheet" href="/${section}.css">
<script type="module" src="/${script}.js"></script>
</head>
<body id="overview">
<header>
  <div class="wrap bar">
    ${brand(home)}
    <div class="tools">
      ${versionChooser(version, url, zh)}
      ${languageSwitch(zh, path)}
      ${repositoryLink}
    </div>
  </div>
</header>
${main}
${siteFooter(zh)}
</body>
</html>`
  return { url, title, html, md }
}

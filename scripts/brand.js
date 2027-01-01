import { readFileSync, writeFileSync } from 'node:fs'

const asset = (name) => readFileSync('public/assets/brand/' + name + '.svg', 'utf8')

// Derive the theme-aware wordmark from the downloadable original.
export const wordmark = asset('dotpanda-ink').replaceAll('#141511', 'currentColor')

// The icon carries the dot in a lockup. Start the viewBox at the P so that
// the letter height and the space between icon and lettering are independent.
function letters(svg) {
  return svg.replace('width="400"', 'width="368"')
    .replace('viewBox="0 0 400 99"', 'viewBox="32 0 368 99"')
    .replace('<title>.Panda</title>', '<title>Panda</title>')
    .replace(/<circle [^>]+\/>/, '')
}

const paired = letters(wordmark)

export function buildBrandAssets() {
  for (const tone of ['ink', 'paper']) {
    const svg = letters(asset('dotpanda-' + tone))
    writeFileSync('dist/assets/brand/panda-' + tone + '.svg', svg)
  }
}

export function brand(href) {
  return `<a class="brand" href="${href}" aria-label="Panda"><img class="brand-mark" src="/assets/brand/panda.svg" width="40" height="40" alt="">${paired}</a>`
}

export const icons = `<link rel="icon" type="image/svg+xml" href="/assets/brand/panda.svg">
<link rel="apple-touch-icon" href="/assets/brand/panda-1024.png">`

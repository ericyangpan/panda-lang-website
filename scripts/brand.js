import { readFileSync } from 'node:fs'

const asset = (name) => readFileSync('public/assets/brand/' + name + '.svg', 'utf8')

// Derive the theme-aware wordmark from the downloadable original.
export const wordmark = asset('dotpanda-ink').replaceAll('#141511', 'currentColor')

export function brand(href) {
  return `<a class="brand" href="${href}" aria-label="Panda"><img class="brand-mark" src="/assets/brand/panda.svg" width="40" height="40" alt="">${wordmark}</a>`
}

export const icons = `<link rel="icon" type="image/svg+xml" href="/assets/brand/panda.svg">
<link rel="apple-touch-icon" href="/assets/brand/panda-1024.png">`

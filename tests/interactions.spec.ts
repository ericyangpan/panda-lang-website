import { test as base, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

const { compiler } = JSON.parse(readFileSync('public/capabilities.json', 'utf8'))
const { version } = JSON.parse(readFileSync('release/macos/release.json', 'utf8'))
const installer = `https://github.com/panda-prime/panda/releases/download/v${version}/Panda-${version}-macOS-arm64.pkg`
const command = 'curl -fsSL https://dotpanda.dev/install.sh | sh'

const test = base.extend({
  page: async ({ page, baseURL }, use, info) => {
    const origin = new URL(baseURL!).origin
    const failures: string[] = []
    let blockedBeacon = false
    page.on('pageerror', error => failures.push(error.message))
    page.on('response', response => {
      const url = new URL(response.url())
      const type = response.request().resourceType()
      if (type === 'document') {
        const policy = response.headers()['content-security-policy']?.split(';').map(rule => rule.trim())
        if (!policy?.includes("script-src 'self' 'wasm-unsafe-eval'"))
          failures.push('Unexpected script policy on ' + url.pathname)
      }
      if (type === 'script' && url.origin !== origin)
        failures.push('Loaded external script from ' + url.origin)
      if (url.pathname === '/cdn-cgi/rum') failures.push('Analytics beacon sent')
    })
    page.on('console', message => {
      if (message.type() !== 'error') return
      const text = message.text()
      // The edge can inject its analytics tag on live document requests.
      // Only its rejection is expected. A loaded script fails the network check.
      if (origin === 'https://dotpanda.dev' && text.includes('script-src') &&
          text.includes('https://static.cloudflareinsights.com/beacon.min.js/') &&
          /violates|refused to load/i.test(text)) {
        blockedBeacon = true
        return
      }
      if (/content.security.policy|refused to|unsafe-inline/i.test(text)) failures.push(text)
    })
    // Exercise the copy handlers without changing the developer's clipboard.
    await page.addInitScript(() => {
      let last = ''
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text: string) => { last = text },
          readText: async () => last,
        },
      })
    })
    await use(page)
    if (blockedBeacon) info.annotations.push({ type: 'CSP', description: 'Blocked Cloudflare Analytics' })
    expect(failures).toEqual([])
  },
})

async function translate(page: Page, path: string) {
  await page.locator('.locale').click()
  await page.waitForURL(url => url.pathname + url.search + url.hash === path)
  await expect(page.locator('html')).toHaveAttribute('lang', path.includes('/zh-Hans/') ? 'zh-Hans' : 'en')
  await expect(page.locator('.locale')).not.toBeFocused()
  await expect(page.locator('main')).toHaveCSS('outline-style', 'none')
}

async function copied(page: Page, text: string) {
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(text)
}

test('home preserves editor state, theme and installer when translating', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#install .primary')).toHaveAttribute('href', installer)
  await expect(page.locator('#install .primary')).toHaveCSS('background-color', 'rgb(202, 54, 35)')
  await expect(page.locator('#install .primary')).toHaveCSS('color', 'rgb(255, 249, 235)')
  await expect(page.locator('.art.mesh')).toBeVisible()
  await expect(page.locator('.art .bamboo')).toBeVisible()
  await page.locator('#input').fill('Lin 熊猫')
  await page.locator('#run').click()
  await expect(page.locator('output.result')).toHaveText('Hello, Lin 熊猫')
  await translate(page, '/zh-Hans/')
  await expect(page.locator('#input')).toHaveValue('Lin 熊猫')
  await expect(page.locator('output')).toHaveText('Hello, Lin 熊猫')
  await expect(page.locator('#run')).toHaveText('运行')
  await page.locator('button[commandfor]').click()
  await copied(page, command)
  for (const [file, expected] of [['square', '144\nOverflow'], ['loop', 'Apple\nPear\nPlum']]) {
    await page.locator('[data-file="' + file + '"]').click()
    await page.locator('#run').click()
    await expect(page.locator('output.result')).toHaveText(expected)
  }
  await page.locator('#copy').click()
  await copied(page, readFileSync('examples/demos/loop.panda', 'utf8').trimEnd())
  await page.locator('#theme').click()
  await translate(page, '/')
  await expect(page.locator('#theme')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('html')).toHaveClass('dark')
  await expect(page.locator('#loop')).toBeVisible()
  await expect(page.locator('output')).toHaveText('Apple\nPear\nPlum')
  await page.locator('#faq summary').first().click()
  await expect(page.locator('#faq details').first()).toHaveAttribute('open', '')
  await page.locator('footer a[href="/about/"]').click()
  await expect(page.locator('html')).toHaveClass('dark')
  await expect(page.locator('.name-equation')).toHaveText('Panda = People and Agents')
  await page.locator('a[href="/design/"]').click()
  await expect(page.locator('.color-vermilion code')).toHaveText('#CA3623')
  await expect(page.locator('.product .on-ink').first()).toBeVisible()
  await expect(page.locator('.product .on-paper').first()).toBeHidden()
})

test('search, examples, history and version links keep the current article and language', async ({ page }) => {
  await page.goto('/docs/input/?source=docs#run')
  const snippet = page.locator('[data-program="hello"]')
  await snippet.locator('input').fill('Pan')
  await snippet.locator('.run').click()
  await expect(snippet.locator('output')).toHaveText('Hello, Pan')
  await translate(page, '/zh-Hans/docs/input/?source=docs#run')
  await expect(snippet.locator('input')).toHaveValue('Pan')
  await expect(snippet.locator('output')).toHaveText('Hello, Pan')
  await expect(page.locator('#navigation [aria-current]')).toHaveText('开发文档')
  await page.locator('.versions button').click()
  await expect(page.locator('#version-list')).toBeVisible()
  await expect(page.locator('#version-list a[href^="/next/"]')).toHaveAttribute('href', '/next/zh-Hans/docs/input/?source=docs#run')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Control+k')
  await page.getByRole('searchbox').fill('Array.get')
  const result = page.locator('dialog .results a').first()
  const target = '/zh-Hans/std/collections/#api-Array.get'
  await expect(result).toHaveAttribute('href', target)
  await page.keyboard.press('ArrowDown')
  await expect(result).toBeFocused()
  await page.keyboard.press('Enter')
  await page.waitForURL(url => url.pathname + url.hash === target)
  await expect(page.locator('dialog')).toBeHidden()
  await expect(page.locator('#navigation [aria-current]')).toHaveText('标准库')
  await expect(page.locator('.tree [aria-current]')).toHaveAttribute('href', '/zh-Hans/std/collections/')
  await expect(page.locator('[id="api-Array.get"]')).toBeInViewport()
  await page.goBack()
  await expect(page.locator('[data-program="hello"]')).toBeVisible()
  await expect(page.locator('#navigation [aria-current]')).toHaveText('开发文档')
  await page.goForward()
  await expect(page.locator('.tree [aria-current]')).toHaveAttribute('href', '/zh-Hans/std/collections/')
})

test('mobile menu, tools and cross-section search work in versioned pages', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const prefix = '/v/' + compiler
  await page.goto(prefix + '/')
  await expect(page.locator('#install')).toHaveCount(0)
  const menu = page.locator('#menu')
  const nav = page.locator('#navigation')
  await menu.press('Enter')
  await expect(nav).toBeVisible()
  await expect(nav.locator('a').first()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(nav).toBeHidden()
  await expect(menu).toBeFocused()
  await menu.click()
  await nav.locator('a[href$="/tools/"]').click()
  await expect(page.locator('#tools')).toBeVisible()
  await translate(page, prefix + '/zh-Hans/tools/')
  await page.locator('.commands button').first().click()
  await copied(page, 'npm ci\nnpm run setup\nnpm run verify')
  await page.locator('.find-docs').click()
  await expect(page.getByRole('searchbox')).toHaveAccessibleName('搜索文档')
  await page.getByRole('searchbox').fill('Array.get')
  await expect(page.locator('dialog .results a').first()).toHaveAttribute('href', prefix + '/zh-Hans/std/collections/#api-Array.get')
  await page.keyboard.press('Enter')
  await expect(page.locator('.tree [aria-current]')).toHaveAttribute('href', prefix + '/zh-Hans/std/collections/')
  await expect(page.locator('.directory')).not.toHaveAttribute('open')
  await page.locator('.directory summary').click()
  await expect(page.locator('.tree')).toBeVisible()
  await page.locator('.directory summary').click()
  await menu.click()
  await nav.locator('a[href$="/cookbook/"]').click()
  await expect(page.locator('.recipe-index')).toBeVisible()
  await page.locator('.recipe-index .prose a[href$="/word-count/"]').click()
  await expect(page.locator('.prose .chapter')).toHaveCount(3)
  await expect(page.locator('.doc-resources a').first()).toHaveAttribute('href', prefix + '/zh-Hans/cookbook/word-count/index.md')
  await translate(page, prefix + '/cookbook/word-count/')
  await page.locator('.versions button').click()
  await page.locator('#version-list a[href^="/next/"]').click()
  await expect(page).toHaveURL(/\/next\/cookbook\/word-count\/$/)
})

test('the progress page stays navigable while the report is unavailable', async ({ page }) => {
  await page.route('**/api/progress', route => route.fulfill({ status: 503 }))
  await page.goto('/progress/')
  await expect(page.getByRole('status')).toContainText('Results unavailable')
  await translate(page, '/zh-Hans/progress/')
  await expect(page.getByRole('status')).toContainText('暂时无法读取结果')
  await page.locator('#navigation a[href="/zh-Hans/docs/"]').click()
  await expect(page.locator('.prose')).toBeVisible()
})

test('language links survive cached documents with an older header in either direction', async ({ page }) => {
  await page.route(url => url.pathname === '/docs/input/', async route => {
    const response = await route.fetch()
    const body = (await response.text()).replace('id="menu"', 'id="old-menu"')
      .replace('id="navigation"', 'id="old-links"')
    await route.fulfill({ response, body })
  })
  const suffix = 'docs/input/?from=book#run'
  await page.goto('/' + suffix)
  await expect(page.locator('#menu')).toHaveCount(0)
  for (const home of ['/zh-Hans/', '/']) {
    const loaded = page.waitForResponse(response => response.request().isNavigationRequest()
      && new URL(response.url()).pathname === home + 'docs/input/')
    await page.locator('.locale').click()
    await loaded
    await expect(page).toHaveURL(home + suffix)
    await expect(page.locator('html')).toHaveAttribute('lang', home === '/' ? 'en' : 'zh-Hans')
    await expect(page.locator('.find-docs')).toBeEnabled()
  }
})

test('only zh-Hans serves Simplified Chinese pages in every edition', async ({ request }) => {
  const registry = await (await request.get('/versions.json')).json()
  const bases = ['/', '/next/', ...registry.versions.map((edition: { path: string }) => edition.path)]
  for (const base of bases) {
    for (const section of ['', 'docs/']) {
      const path = base + 'zh-Hans/' + section
      const current = await request.get(path, { maxRedirects: 0 })
      expect(current.status(), path).toBe(200)
      expect(await current.text(), path).toContain('lang="zh-Hans"')
      const legacy = base + 'zh/' + section
      const removed = await request.get(legacy, { maxRedirects: 0 })
      expect(removed.status(), legacy).toBe(404)
      expect(removed.headers().location, legacy).toBeUndefined()
    }
  }
})

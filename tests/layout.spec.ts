import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

const views = [
  '', 'docs/', 'docs/input/', 'std/', 'std/collections/', 'cookbook/',
  'cookbook/word-count/', 'tools/', 'progress/', 'about/', 'design/',
]
const widths = [1440, 1920, 1536, 1366, 1305, 1304, 1280, 1201, 1200, 1153, 1152, 1121, 1120, 1025, 1024, 849, 848, 768, 390, 369, 320]

async function measure(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 })
  return page.evaluate(async () => {
    await document.fonts.ready
    const bounds = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
    const bar = bounds('header .bar')
    const brand = bounds('header .brand')
    const footer = bounds('footer')
    // Home and Design have several independent full-width content sections.
    const content = [...document.querySelectorAll('.doc-layout, main.wrap, main .wrap')]
      .map(element => {
        const rect = element.getBoundingClientRect()
        return { section: element.id || element.className, left: rect.left, right: rect.right }
      })
    const nav = bounds('#navigation')
    const menu = bounds('#menu')
    const controls = [...document.querySelectorAll('header .brand, #navigation, .tools > *')]
      .map(el => el.getBoundingClientRect()).filter(rect => rect.width)
    // A stable scrollbar gutter can be included in clientWidth but excluded
    // from layout. Let the engine resolve vw for its own scrollbar mode.
    const viewport = bounds('html').width
    const probe = document.createElement('div')
    probe.style.position = 'fixed'
    probe.style.width = 'clamp(1rem, 4vw, 5rem)'
    document.body.append(probe)
    const gutter = probe.getBoundingClientRect().width
    probe.remove()
    return {
      available: viewport - 2 * gutter,
      content,
      edges: { left: bar.left, right: bar.right },
      center: bar.left + bar.right - viewport,
      overflow: document.documentElement.scrollWidth - viewport,
      collision: controls.some((rect, i) => rect.right > bar.right + 0.5 ||
        (i > 0 && rect.left < controls[i - 1].right - 0.5)),
      menu: menu.width > 0,
      nav: nav.width > 0,
      frame: {
        bar: [bar.left, bar.width, bar.height],
        footer: [footer.left, footer.width, footer.height],
        brand: [brand.left, brand.width, brand.height],
        controls: controls.map(rect => [rect.left, rect.width, rect.height]),
      },
    }
  })
}

for (const home of ['/', '/zh-Hans/']) {
  test(home + ' aligns every content section with the shared header and footer', async ({ page }, info) => {
    // Do not make CI depend on the live main-branch report.
    await page.route('**/api/progress', route => route.fulfill({ status: 503 }))
    const frames = new Map<number, Awaited<ReturnType<typeof measure>>['frame']>()
    for (const slug of views) {
      const path = home + slug
      const response = await page.goto(path)
      expect(response?.ok(), path).toBe(true)
      await expect(page.locator('.find-docs')).toBeEnabled()
      await expect(page.locator('#navigation a')).toHaveCount(5)
      for (const width of widths) {
        const label = path + ' at ' + width + 'px'
        const m = await measure(page, width)
        expect(m.overflow, label).toBeLessThanOrEqual(0)
        expect(m.collision, label).toBe(false)
        expect(m.menu, label).toBe(width <= 1024)
        expect(m.nav, label).toBe(!m.menu)
        expect(Math.abs(m.center), label).toBeLessThan(1)
        expect(m.content.length, label).toBeGreaterThan(0)
        for (const { section, left, right } of m.content) {
          expect({ left, right }, label + ' ' + section).toEqual(m.edges)
        }
        expect(Math.abs(m.frame.bar[1] - Math.min(m.available, 1200)), label).toBeLessThan(1)
        expect(m.frame.footer.slice(0, 2), label).toEqual(m.frame.bar.slice(0, 2))
        if (!frames.has(width)) frames.set(width, m.frame)
        expect(m.frame, label).toEqual(frames.get(width))

        if (width !== 1440 && width !== 390) continue
        // Compare pixels from this same browser run. Only the active section can vary.
        const screenshot = await page.locator('header').screenshot({
          animations: 'disabled',
          mask: [page.locator('#navigation:visible')],
        })
        const name = 'header-' + width + '.png'
        if (slug === '') {
          const reference = info.snapshotPath(name)
          mkdirSync(dirname(reference), { recursive: true })
          writeFileSync(reference, screenshot)
        } else {
          expect(screenshot, label).toMatchSnapshot(name, { threshold: 0.04, maxDiffPixels: 0 })
        }
      }
    }
  })
}

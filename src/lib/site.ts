import { aboutPage } from './about.ts'
import { designPage } from './design.ts'
import { progressPage } from './progress.ts'
import { toolsPage } from './tools.ts'
import { english, chinese } from '../../scripts/content.js'
import { catalog } from '../../scripts/examples.js'

export const origin = 'https://dotpanda.dev'
export const version: string = catalog.compiler
export const locales = [false, true] as const

export function language(zh: boolean) {
  const t = zh ? chinese : english
  const home = zh ? '/zh-Hans/' : '/'
  const labels = {
    docs: zh ? '开发文档' : 'Docs',
    std: zh ? '标准库' : 'Standard library',
    cookbook: zh ? '编程实例' : 'Cookbook',
    tools: zh ? '开发工具' : 'Tools',
  }
  const search = zh ? '搜索文档' : 'Search docs'
  return { t, home, zh, labels, search, lang: zh ? 'zh-Hans' : 'en' }
}

export function projects(zh: boolean) {
  return [
    aboutPage(origin, zh),
    designPage(origin, zh),
    progressPage(origin, zh),
    toolsPage(origin, zh),
  ]
}

export type Locale = ReturnType<typeof language>
export type Project = ReturnType<typeof projects>[number]
export type Section = keyof Locale['labels']
export type PageKind = Project['kind'] | 'home' | 'article' | 'error'

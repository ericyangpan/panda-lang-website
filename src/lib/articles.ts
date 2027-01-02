import { articles } from '../../scripts/docs.js'
import { language, type Section } from './site'

export interface Article {
  url: string
  path: string
  title: string
  group: string
  intro: string
  sections: { id: string, label: string, body: string, isApi?: boolean }[]
  library?: boolean
  cookbook?: boolean
}

export interface Chapter {
  page: Article
  section: Exclude<Section, 'tools'>
  title: string
  siblings: Article[]
  index: number
}

export function chapters(zh: boolean): Chapter[] {
  const pages: Article[] = articles(zh)
  const { labels } = language(zh)
  return pages.map(page => {
    const section = page.cookbook ? 'cookbook' : page.library ? 'std' : 'docs'
    const label = labels[section]
    const title = page.path === 'cookbook/' ? page.title
      : page.title === label ? label + ' · Panda' : page.title + ' · Panda ' + label
    const siblings = pages.filter(p => p.library === page.library && p.cookbook === page.cookbook)
    return { page, section, title, siblings, index: siblings.indexOf(page) }
  })
}

import { readFileSync } from 'node:fs'

const assets = '/assets/brand/'
const palette: Record<string, string> = JSON.parse(readFileSync('public' + assets + 'palette.json', 'utf8'))
const colors = [
  ['vermilion', '朱', 'Vermilion Red'],
  ['bamboo', '竹', 'Bamboo Green'],
  ['ink', '墨', 'Ink Black'],
  ['paper', '纸', 'Paper White'],
]

export function designPage(base: string, zh: boolean) {
  const local = (en: string, cn: string) => zh ? cn : en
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
  const description = local('Panda and Bamboo logos, color palette and typography.', 'Panda 和 Bamboo 的图标、字标、色彩与字体。')
  return {
    kind: 'design' as const, url: (zh ? '/zh-Hans/' : '/') + 'design/',
    title, description, md, local, motto, family, color, type, notice, pairing, products, assets, colors, palette,
  }
}

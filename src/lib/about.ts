import { chinese, english, github, tooling, website } from '../../scripts/content.js'

export function aboutPage(base: string, zh: boolean) {
  const local = (en: string, cn: string) => zh ? cn : en
  const title = local('About Panda', '关于 Panda')
  const home = zh ? '/zh-Hans/' : '/'
  const description = local(english.intro, chinese.intro)
  const detail = local(
    'Readers can see from a function’s signature what it returns, how it can fail and which capabilities it needs. Agents use that signature to write calls. The compiler checks each call against the signature.',
    '读者从函数签名就能看出函数返回什么、可能遇到哪些错误、需要哪些能力。智能体根据签名编写调用代码，编译器检查每次调用是否符合签名的要求。',
  )
  const links = [
    [github, local('Language and compiler', '语言与编译器'), 'panda-prime/panda'],
    [tooling, local('Editor tools', '编辑器工具'), 'panda-prime/tooling'],
    [website, local('Website and docs', '官网与文档'), 'panda-prime/website'],
    [home + 'progress/', local('Development', '开发进展'), local('Main branch checks and milestones', '主分支验证与里程碑')],
    [home + 'design/', local('Design system', '设计系统'), local('Logos, colors and typography', '图标、字标、色彩与字体')],
  ]
  const md = [
    '# ' + title, description, '## Panda = People and Agents', detail, '## Panda Prime',
    ...links.map(([href, label]) => `- [${label}](${href.startsWith('/') ? base + href : href})`),
    `[MIT](${base}/LICENSE.txt)`,
  ].join('\n\n') + '\n'
  return {
    kind: 'about' as const, url: (zh ? '/zh-Hans/' : '/') + 'about/',
    title, description, md, detail, links,
  }
}

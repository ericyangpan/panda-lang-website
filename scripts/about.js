import { github, tooling, website } from './content.js'
import { icon } from './icons.js'
import { projectPage } from './project.js'

export function aboutPage(base, zh, version) {
  const local = (en, cn) => zh ? cn : en
  const title = local('About Panda', '关于 Panda')
  const home = zh ? '/zh/' : '/'
  const description = local(
    'Panda is a statically typed programming language designed for agents to write and people to read.',
    'Panda 是一门静态类型编程语言，旨在让人更容易读懂智能体写的代码。',
  )
  const detail = local(
    'A function signature tells you what a function returns, how it can fail and which capabilities it uses. The compiler checks those declarations against the code.',
    '读一个函数的签名，就能知道它返回什么、可能遇到哪些错误、需要哪些能力。编译器会检查这些声明是否与代码一致。',
  )
  const links = [
    [github, local('Language and compiler', '语言与编译器'), 'panda-prime/panda'],
    [tooling, local('Editor tools', '编辑器工具'), 'panda-prime/tooling'],
    [website, local('Website and docs', '官网与文档'), 'panda-prime/website'],
    [home + 'design/', local('Design system', '设计系统'), local('Logos, colors and typography', '图标、字标、色彩与字体')],
  ]
  const main = `<main class="wrap about" id="about">
    <div class="about-intro">
      <img src="/assets/brand/panda.svg" width="108" height="108" alt="">
      <div>
        <h1>${title}</h1>
        <p>${description}</p>
      </div>
    </div>
    <p class="about-detail">${detail}</p>
    <section id="project">
      <h2>Panda Prime</h2>
      ${links.map(([href, label, note]) => `<a href="${href}">
        <strong>${label}</strong><span>${note}</span>${icon('arrow')}
      </a>`).join('')}
    </section>
  </main>`
  const md = [
    '# ' + title, description, detail, '## Panda Prime',
    ...links.map(([href, label]) => `- [${label}](${href.startsWith('/') ? base + href : href})`),
    `[MIT](${base}/LICENSE.txt)`,
  ].join('\n\n') + '\n'
  return projectPage({ base, zh, version, section: 'about', title, description, main, md })
}

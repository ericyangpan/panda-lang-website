import { github, tooling, website } from './content.js'
import { icon } from './icons.js'
import { projectPage } from './project.js'

export function aboutPage(base, zh, version) {
  const local = (en, cn) => zh ? cn : en
  const title = local('About Panda', '关于 Panda')
  const home = zh ? '/zh/' : '/'
  const description = local(
    'Panda is a statically typed programming language designed to make code easier for people to read and easier for agents to write correctly.',
    'Panda 是一门静态类型编程语言，旨在让人更容易读懂代码，也让智能体更容易写对代码。',
  )
  const name = local(
    'Take the P from People and the A from Agents. Keep the word “and” between them and you get Panda.',
    '取 People（人）的 P 和 Agents（智能体）的 A，保留中间的 and，就拼成了 Panda。',
  )
  const detail = local(
    'A function signature tells you what the function returns, how it can fail and which capabilities it needs. If an agent writes a call that leaves an error unhandled, the compiler points it out so the agent can fix it.',
    '只看函数签名，读者就能知道函数返回什么、可能遇到哪些错误、需要哪些能力。如果调用代码漏掉了错误处理，智能体可以根据编译器的提示补上。',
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
    <div class="about-detail">
      <h2>People and Agents</h2>
      <p>${name}</p>
      <p>${detail}</p>
    </div>
    <section id="project">
      <h2>Panda Prime</h2>
      ${links.map(([href, label, note]) => `<a href="${href}">
        <strong>${label}</strong><span>${note}</span>${icon('arrow')}
      </a>`).join('')}
    </section>
  </main>`
  const md = [
    '# ' + title, description, '## People and Agents', name, detail, '## Panda Prime',
    ...links.map(([href, label]) => `- [${label}](${href.startsWith('/') ? base + href : href})`),
    `[MIT](${base}/LICENSE.txt)`,
  ].join('\n\n') + '\n'
  return projectPage({ base, zh, version, section: 'about', title, description, main, md })
}

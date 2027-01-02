import { projectPage } from './project.js'
import { github } from './content.js'

export function progressPage(base, zh, version) {
  const title = zh ? '开发进展' : 'Development'
  const description = zh
    ? '跟踪 Panda 主分支的语言能力、验证结果、版本变化和发布路线。'
    : 'Track language features, checks, changes and release milestones on Panda’s main branch.'
  const main = `<main class="wrap progress" id="progress">
    <div class="progress-heading">
      <h1>${title}</h1>
      <a class="branch" href="${github}">panda-prime/panda · main ↗</a>
    </div>
    <p class="progress-message" role="status">${zh ? '正在读取主分支的验证结果…' : 'Loading main branch results…'}</p>
    <div id="dashboard"></div>
    <noscript>${description} <a href="${github}">GitHub ↗</a></noscript>
  </main>`
  const md = [
    '# ' + title, description,
    zh ? '主分支的 Linux 检查与三平台发布验收分开记录。' :
      'Linux development checks are separate from cross-platform release verification.',
    `[GitHub](${github}) · [MIT](${base}/LICENSE.txt)`,
  ].join('\n\n') + '\n'
  return projectPage({ base, zh, version, section: 'progress', script: 'progress', title, description, main, md })
}

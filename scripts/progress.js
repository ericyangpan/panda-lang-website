import { readFileSync } from 'node:fs'
import { projectPage } from './project.js'
import { github } from './content.js'

const read = name => JSON.parse(readFileSync('release/' + name + '.json', 'utf8'))
const release = read('ecosystem')
const mac = read('macos/compatibility')
const platforms = ['macos-arm64', 'linux-x86_64', 'windows-x86_64']
const crossPlatform = release.verificationScope === 'cross-platform' && platforms.every(k => release.kits[k])

export function progressPage(base, zh, version) {
  const title = zh ? '开发进展' : 'Development'
  const description = zh
    ? '查看 Panda 的 1.0 验收进度、近期交付、测试缺口与各版 API 变化。'
    : 'Track Panda 1.0 readiness, recent changes, coverage gaps and API differences across versions.'
  const main = `<main class="wrap progress" id="progress">
    <div class="progress-heading">
      <h1>${title}</h1>
      <a class="branch" href="${github}">panda-prime/panda · main ↗</a>
    </div>
    <p class="progress-message" role="status">${zh ? '正在读取主分支的验证结果…' : 'Loading main branch results…'}</p>
    <div id="dashboard" data-release="${release.compilerVersion}" data-installer="${mac.version}"
      data-tasks="${mac.sourceOnlyTasks.length}" data-compiler="${crossPlatform ? release.sourceRevisions.compiler : ''}"></div>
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

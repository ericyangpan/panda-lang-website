import release from '../../release/ecosystem.json' with { type: 'json' }
import mac from '../../release/macos/compatibility.json' with { type: 'json' }
import { github } from '../../scripts/content.js'

const platforms = ['macos-arm64', 'linux-x86_64', 'windows-x86_64'] as const
const crossPlatform = release.verificationScope === 'cross-platform' && platforms.every(k => release.kits[k])

export function progressPage(base: string, zh: boolean) {
  const title = zh ? '开发进展' : 'Development'
  const description = zh
    ? '查看 Panda 的 1.0 验收进度、近期交付、测试缺口与各版 API 变化。'
    : 'Track Panda 1.0 readiness, recent changes, coverage gaps and API differences across versions.'
  const md = [
    '# ' + title, description,
    zh ? '主分支的 Linux 检查与三平台发布验收分开记录。' :
      'Linux development checks are separate from cross-platform release verification.',
    `[GitHub](${github}) · [MIT](${base}/LICENSE.txt)`,
  ].join('\n\n') + '\n'
  return {
    kind: 'progress' as const, url: (zh ? '/zh-Hans/' : '/') + 'progress/',
    title, description, md,
    release: release.compilerVersion,
    installer: mac.version,
    tasks: mac.sourceOnlyTasks.length,
    compiler: crossPlatform ? release.sourceRevisions.compiler : '',
  }
}

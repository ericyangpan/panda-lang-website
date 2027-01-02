import assert from 'node:assert/strict'
import { appendFileSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const source = (file) => join('release/macos', file)
const read = (file) => readFileSync(source(file), 'utf8')
const command = 'curl -fsSL https://dotpanda.dev/install.sh | sh'

const releases = 'https://github.com/panda-prime/panda/releases'

export function macRelease() {
  const { version, team, sha256, bytes } = JSON.parse(read('release.json'))
  assert.match(version, /^\d+\.\d+\.\d+$/)
  assert.match(team, /^[A-Z0-9]{10}$/)
  assert.match(sha256, /^[a-f0-9]{64}$/)
  assert.ok(Number.isSafeInteger(bytes) && bytes > 0)
  const path = `${releases}/download/v${version}/Panda-${version}-macOS-arm64.pkg`
  const release = `${releases}/tag/v${version}`
  return { version, team, sha256, path, release, command, size: Math.round(bytes / 1e5) / 10 }
}

export function macInstaller(root) {
  const { version, team, sha256, path } = macRelease()
  const script = read('install.sh.in')
    .replaceAll('@VERSION@', version)
    .replaceAll('@TEAM@', team)
    .replaceAll('@URL@', path)
    .replaceAll('@SHA256@', sha256)
  assert.doesNotMatch(script, /@[A-Z0-9]+@/)
  writeFileSync(join(root, 'install.sh'), script)
  for (const file of ['install.css', 'install.js']) copyFileSync(source(file), join(root, file))
  appendFileSync(join(root, '_headers'), `
/install.sh
  Content-Type: text/plain; charset=utf-8
  Cache-Control: no-cache, must-revalidate
`)
  for (const lang of ['', 'zh-Hans']) {
    const file = join(root, lang, 'docs/projects/index.html')
    const html = readFileSync(file, 'utf8')
    const heading = /<h2 id="install">.*?<\/h2>/
    assert.match(html, heading)
    const zh = lang === 'zh-Hans'
    const guide = macGuide(zh, { version, path })
    const edition = zh ? '运行本版文档中的示例' : 'Running examples from this documentation version'
    writeFileSync(file, html.replace(heading, (title) => `${title}${guide}<h3>${edition}</h3>`))
  }
}

function macGuide(zh, { version, path }) {
  return zh
    ? `<h3>macOS · Panda ${version}</h3><p><strong>Apple 芯片 Mac</strong>（macOS 13 及以上）可下载 <a href="${path}">Panda ${version} 安装包</a>，双击后按提示授权。也可以在终端运行 <code class="language-sh">${command}</code>。两种方式都使用经过 Apple 公证的同一个系统安装包，需要管理员权限。</p>
<p>安装完成后，新开终端窗口运行 <code class="language-sh">panda --version</code>，应显示 <samp>panda ${version}</samp>。当前窗口可运行 <code class="language-sh">/Library/Panda/bin/panda --version</code>。<a href="/install.sh">查看安装脚本</a> · <a href="${path}.sha256">SHA-256</a></p>`
    : `<h3>macOS · Panda ${version}</h3><p><strong>Apple silicon Macs</strong> running macOS 13 or later can use the <a href="${path}">Panda ${version} installer</a>. Double-click the package or run <code class="language-sh">${command}</code> in Terminal. Both methods use the same Apple-notarized package and require administrator privileges.</p>
<p>Open a new Terminal window and run <code class="language-sh">panda --version</code>. Expect <samp>panda ${version}</samp>. In an existing window, use <code class="language-sh">/Library/Panda/bin/panda --version</code>. <a href="/install.sh">View script</a> · <a href="${path}.sha256">SHA-256</a></p>`
}

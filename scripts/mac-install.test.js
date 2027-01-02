import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'

const read = (file) => readFileSync('dist/' + file, 'utf8')
const { version, sha256, team } = JSON.parse(readFileSync('release/macos/release.json', 'utf8'))
const name = `Panda-${version}-macOS-arm64.pkg`
const releases = 'https://github.com/panda-prime/panda/releases'
const url = `${releases}/download/v${version}/${name}`
const command = 'curl -fsSL https://dotpanda.dev/install.sh | sh'

test('the download, checksum and terminal installer pin the same signed package', () => {
  const script = read('install.sh')
  if (process.platform !== 'win32') execFileSync('/bin/sh', ['-n', 'dist/install.sh'])
  for (const required of [url, sha256, team, '--verify-only'])
    assert.ok(script.includes(required), required)
  // GitHub asset downloads can end early (curl 18) or lose an HTTP/2 stream.
  assert.match(script, /--retry 2 --retry-all-errors /)
  assert.doesNotMatch(script, /@(?:TEAM|VERSION|URL|SHA256)@|\.zip|\.app\//)
  const headers = read('_headers')
  assert.ok(headers.includes('/install.sh\n  Content-Type: text/plain; charset=utf-8'))
  assert.ok(!headers.includes('/downloads/'))
  assert.ok(!script.includes('/downloads/'))
})

test('legacy package and digest URLs always redirect to their original release', () => {
  const rules = read('_redirects').trim().split('\n')
  for (const suffix of ['', '.sha256']) {
    const file = 'Panda-0.25.3-macOS-arm64.pkg' + suffix
    const from = '/downloads/0.25.3/' + file
    assert.deepEqual(rules.filter(line => line.startsWith(from + ' ')),
      [`${from} ${releases}/download/v0.25.3/${file} 308`])
  }
})

test('the English and Chinese pages offer the same macOS installer outside archived editions', () => {
  for (const prefix of ['', 'zh/']) {
    const page = read(prefix + 'index.html')
    assert.ok(page.includes(`href="${releases}/tag/v${version}">v${version}</a>`))
    assert.ok(page.includes('commandfor="panda-command"'))
    assert.ok(page.includes('id="panda-command">' + command + '</code>'))
    assert.ok(page.includes('href="/' + prefix + 'docs/projects/#install"'))
    for (const html of [page, read(prefix + 'docs/projects/index.html')]) {
      for (const token of [command, version, `href="${url}"`,
        `href="${url}.sha256"`, 'href="/install.sh"'])
        assert.ok(html.includes(token), token)
      assert.ok(!html.includes('/downloads/'))
      assert.doesNotMatch(html, /-installer\.zip/)
    }
  }
  const files = readdirSync('dist', { recursive: true }).map((f) => f.replaceAll('\\', '/'))
  assert.ok(files.every(f => !/\.pkg(?:\.sha256)?$/.test(f)))
  assert.deepEqual(files.filter((f) => f.endsWith('install.sh')), ['install.sh'])
  assert.ok(files.every((f) => !f.endsWith('-installer.zip')))
})

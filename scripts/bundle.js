import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { publishedDigest } from './edition-upgrade.js'

// Both standalone and compiler deployments replace the entire Workers asset set.
export function checkBundle(root) {
  const read = path => readFileSync(join(root, path), 'utf8')
  const index = JSON.parse(read('versions.json'))
  for (const { path, pages } of index.versions) {
    const prefix = path.slice(1)
    const summary = JSON.parse(read(prefix + 'std/examples.json'))
    const listed = new Set(pages)
    for (const page of pages) {
      const pair = page.startsWith('/zh-Hans/') ? page.slice('/zh-Hans'.length) : '/zh-Hans' + page
      assert.ok(listed.has(pair), 'Missing counterpart for ' + path + page.slice(1))
    }
    assert.ok(!existsSync(join(root, prefix, 'zh')), 'Legacy locale folder in ' + path)
    for (const { description, zhUrl } of Object.values(summary.examples)) {
      assert.ok(description['zh-Hans'] && description.en, 'Incomplete translation in ' + path)
      assert.ok(new URL(zhUrl).pathname.startsWith(path + 'zh-Hans/'), 'Incorrect locale in ' + zhUrl)
    }
  }
  const cookbook = JSON.parse(read('cookbook/examples.json'))
  const tasks = Object.keys(cookbook.examples)
  assert.equal(index.preview, cookbook.compiler)
  assert.ok(tasks.length >= 100, 'Incomplete Cookbook')
  const { version, sha256 } = JSON.parse(readFileSync('release/macos/release.json'))
  const pkg = `https://github.com/panda-prime/panda/releases/download/v${version}/Panda-${version}-macOS-arm64.pkg`
  const script = read('install.sh')
  assert.ok(script.includes(pkg) && script.includes(sha256), 'Unexpected installer')
  assert.ok(!existsSync(join(root, 'downloads')), 'Retired downloads')
  assert.doesNotMatch(read('_redirects'), /^\/downloads\//m)
  for (const file of ['style.css', 'navigation.js', 'search.js', 'app.js', 'docs.js', 'docs.css',
    'install.css', 'install.js', 'tools.css', 'tools.js',
    'progress.js', 'progress-metrics.js', 'progress-zh-Hans.js', 'progress.css'])
    assert.ok(read(file).length, file)
  for (const lang of ['', 'zh-Hans/']) {
    const home = read(lang + 'index.html')
    for (const href of [pkg, pkg + '.sha256', '/install.sh',
      ...['tools', 'progress', 'cookbook'].map(section => '/' + lang + section + '/')])
      assert.ok(home.includes('href="' + href + '"'), 'Missing ' + href)
    for (const section of ['docs', 'std', 'cookbook', 'tools', 'progress', 'about', 'design',
      ...tasks.map(id => 'cookbook/' + id)]) {
      const path = lang + section + '/'
      assert.ok(index.versions[0].pages.includes('/' + path), path)
      for (const file of ['index.html', 'index.md'])
        assert.ok(read(path + file).length, path + file)
    }
  }
  return { tasks: tasks.length, installer: { version, sha256 } }
}

export function checkUpgrade(live, next, head) {
  assert.equal(next.website, head, 'Only the current GitHub main commit may be published')
  for (const [version, digest] of Object.entries(live.editions)) {
    assert.ok(Object.hasOwn(next.editions, version), 'Missing edition ' + version)
    if (version !== next.compilerVersion)
      assert.equal(next.editions[version], publishedDigest(version, digest), 'Archive changed for ' + version)
  }
  assert.ok(next.tasks >= (live.tasks ?? 100), 'Cookbook lost tasks')
}

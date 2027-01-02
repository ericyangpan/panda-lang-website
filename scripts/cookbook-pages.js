// Build ordinary documentation pages so navigation, search, Markdown and
// version snapshots use the same records as the runnable task catalog.
const code = (lang, value) => ['```' + lang, value, '```'].join('\n')

export function cookbookPages({ groups, recipes }, zh, docs, compiler) {
  const language = zh ? 'zh-Hans' : 'en'
  const local = (en, cn) => zh ? cn : en
  const home = zh ? '/zh-Hans/' : '/'
  const url = home + 'cookbook/'
  const name = local('Cookbook', '编程实例')
  const count = Object.keys(recipes).length
  const refs = new Map()
  for (const page of docs) {
    if (!page.library) refs.set(page.path.split('/')[1], '[' + page.title + '](' + page.url + ')')
    for (const { isApi, label, id } of page.sections)
      if (isApi) refs.set(label, '[`' + label + '`](' + page.url + '#' + id + ')')
  }
  function page(id, group, title, intro, sections) {
    const path = 'cookbook/' + (id ? id + '/' : '')
    const source = ['# ' + title, intro, ...sections.map((s) =>
      '## ' + s.label + '\n\n' + s.body,
    )].join('\n\n')
    return { cookbook: true, path, url: home + path, group, title, intro, sections, source }
  }
  const index = page('', name, local('Panda Cookbook', 'Panda 编程实例'),
    local(
      count + ' tasks for Panda ' + compiler + '. Each program includes a command and its expected output.',
      count + ' 个常见编程任务，适用于 Panda ' + compiler + '。每个程序都附有运行命令和预期输出。',
    ), groups.map(({ id, name, tasks }) => ({
      id, label: name[language],
      body: tasks.map((t, i) => (i + 1) + '. [' + t.title[language] + '](' + url + t.id + '/)').join('\n'),
    })))
  const pages = [index]
  for (const group of groups) {
    for (const { id } of group.tasks) {
      const { title, summary, source, command, output, request, api, see } = recipes[id]
      const run = [code('sh', command)]
      if (request) run.push(
        local('Send the request in a second terminal.', '在另一个终端发送请求。'),
        code('sh', request),
      )
      const links = ['[' + group.name[language] + '](' + url + '#' + group.id + ')']
      const reference = api ?? see
      if (!refs.has(reference)) throw Error(id + ' references missing page ' + reference)
      links.push(refs.get(reference))
      const sections = [
        { id: 'program', label: local('Program', '程序'), body: [
          local('Save this program as `example.panda` in an empty directory.',
            '在空目录中将程序保存为 `example.panda`。'),
          code('panda', source.slice(0, -1)),
        ].join('\n\n') },
        { id: 'run', label: local('Run', '运行'), body: run.join('\n\n') },
        { id: 'output', label: request ? local('Response body', '响应正文') : local('Expected output', '预期输出'),
          body: code('text', output) + '\n\n' + links.join(' · ') },
      ]
      pages.push(page(id, group.name[language], title[language], summary[language], sections))
    }
  }
  return pages
}

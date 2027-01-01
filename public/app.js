import { setupNavigation } from './navigation.js'
import './toggle-theme.js'
import { execute } from './runtime.js'

const find = (selector) => document.querySelector(selector)
const menu = find('#menu')
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', open)
  find('nav').classList.toggle('open', open)
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true')
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target)) toggleMenu(false)
})
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    toggleMenu(false)
    menu.focus()
  }
})
function syncAnchor() {
  find('.locale').hash = location.hash
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash && link.hash === (location.hash || '#overview'))
      link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
syncAnchor()
window.addEventListener('hashchange', syncAnchor)

const input = find('#input')
const output = find('output')
const run = find('#run')
const files = document.querySelectorAll('[data-file]')
const notes = document.querySelectorAll('.note')
const copy = find('#copy')
let revision = 0
let timer

function reset() {
  revision++
  output.textContent = output.dataset.ready
  output.className = ''
  run.disabled = false
}

input.oninput = reset
for (const file of files) {
  file.onclick = () => {
    for (const [i, button] of files.entries()) {
      button.setAttribute('aria-pressed', button === file)
      find('#' + button.dataset.file).hidden = button !== file
      notes[i].hidden = button !== file
    }
    input.parentElement.hidden = file.dataset.file !== 'hello'
    copy.classList.remove('done')
    reset()
  }
}

copy.onclick = async () => {
  const code = find('pre:not([hidden]) code')
  try {
    await navigator.clipboard.writeText(code.textContent)
    copy.classList.add('done')
    clearTimeout(timer)
    timer = setTimeout(() => copy.classList.remove('done'), 1600)
  } catch {
    window.getSelection().selectAllChildren(code)
  }
}

find('form').onsubmit = async (event) => {
  event.preventDefault()
  const id = ++revision
  const name = find('pre:not([hidden])').id
  run.disabled = true
  output.textContent = '…'
  try {
    const url = new URL('./demos/' + name + '.wasm', import.meta.url)
    const response = await fetch(url)
    if (!response.ok) throw new Error(response.status)
    const text = await execute(await response.arrayBuffer(), input.value)
    if (revision !== id) return
    output.textContent = text
    output.className = 'result'
  } catch {
    if (revision !== id) return
    output.textContent = output.dataset.error
    output.className = 'error'
  } finally {
    if (revision === id) {
      run.disabled = false
      if (output.getBoundingClientRect().bottom > innerHeight)
        output.scrollIntoView({ block: 'center' })
    }
  }
}

for (const button of document.querySelectorAll('button[disabled]')) {
  button.disabled = false
}

setupNavigation({
  anchors: 'main section[id]',
  swap(next) {
    // Keep the editor mounted, including its active file, input and last run.
    for (const selector of ['nav', '.intro', '#guide', 'footer']) {
      find(selector).replaceWith(next.querySelector(selector))
    }
    for (const selector of ['#menu', '#examples', '.files', '#copy', '.mesh']) {
      find(selector).ariaLabel = next.querySelector(selector).ariaLabel
    }
    const translated = next.querySelector('#copy')
    copy.title = translated.title
    copy.dataset.feedback = translated.dataset.feedback
    input.parentElement.firstChild.data =
      next.querySelector('label').firstChild.data
    Object.assign(output.dataset, next.querySelector('output').dataset)
    if (output.className === 'error') output.textContent = output.dataset.error
    else if (!output.className && !run.disabled)
      output.textContent = output.dataset.ready
    for (const selector of [
      '#run',
      '.output-title',
      '.note',
      '#faq h2',
      '#faq summary',
      '#faq p',
    ]) {
      const nodes = next.querySelectorAll(selector)
      document
        .querySelectorAll(selector)
        .forEach((node, i) => node.replaceChildren(...nodes[i].childNodes))
    }
  },
  after: syncAnchor,
})

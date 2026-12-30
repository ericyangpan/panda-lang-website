import { execute } from './runtime.js'

const find = (selector) => document.querySelector(selector)
const theme = find('#theme')
const root = document.documentElement
theme.setAttribute('aria-pressed', root.classList.contains('dark'))
theme.onclick = () => {
  const dark = root.classList.toggle('dark')
  theme.setAttribute('aria-pressed', dark)
  try {
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  } catch {}
}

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
    if (link.hash === (location.hash || '#overview'))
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
    const response = await fetch('/demos/' + name + '.wasm')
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

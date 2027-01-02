let timer
let lastMessage

async function copyInstall(button, command) {
  const status = button.nextElementSibling
  clearTimeout(timer)
  let message
  try {
    await navigator.clipboard.writeText(command.textContent)
    button.dataset.copied = ''
    message = button.dataset.success
  } catch {
    window.getSelection()?.selectAllChildren(command)
    delete button.dataset.copied
    message = button.dataset.failure
  }
  if (message === lastMessage) message += '\u00a0'
  lastMessage = status.textContent = message
  timer = setTimeout(() => {
    delete button.dataset.copied
    status.textContent = ''
  }, 2400)
}

// The language switch replaces the intro, including the copy button.
if ('CommandEvent' in window) {
  document.addEventListener('command', (event) => {
    if (event.command === '--copy-install') copyInstall(event.source, event.target)
  }, true)
} else {
  document.addEventListener('click', (event) => {
    const button = event.target.closest('button[command="--copy-install"]')
    if (button && !event.defaultPrevented)
      copyInstall(button, document.getElementById(button.getAttribute('commandfor')))
  })
}

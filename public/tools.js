import './project.js'

document.addEventListener('click', async event => {
  const button = event.target.closest('.commands button')
  if (!button) return
  const code = button.parentElement.querySelector('code')
  const status = document.querySelector('.copy-status')
  const zh = document.documentElement.lang === 'zh-Hans'
  try {
    await navigator.clipboard.writeText(code.textContent)
    button.classList.add('copied')
    status.textContent = zh ? '命令已复制' : 'Commands copied'
  } catch {
    getSelection().selectAllChildren(code)
    status.textContent = zh ? '请手动复制选中的命令' : 'Copy the selected commands manually'
  }
  setTimeout(() => {
    button.classList.remove('copied')
    status.textContent = ''
  }, 1800)
})

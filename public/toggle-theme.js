const theme = document.querySelector('#theme')
const root = document.documentElement
theme.setAttribute('aria-pressed', root.classList.contains('dark'))
theme.onclick = () => {
  const dark = root.classList.toggle('dark')
  theme.setAttribute('aria-pressed', dark)
  try {
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  } catch {}
}
theme.disabled = false

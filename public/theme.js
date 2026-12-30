try {
  if (localStorage.getItem('theme') === 'dark')
    document.documentElement.classList.add('dark')
} catch {
  /* Local storage may be disabled. */
}

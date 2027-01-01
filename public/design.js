import './toggle-theme.js'
import { setupNavigation } from './navigation.js'

setupNavigation({
  anchors: 'main, section[id]',
  swap(next) {
    for (const selector of ['.brand', 'main', 'footer'])
      document.querySelector(selector).replaceWith(next.querySelector(selector))
  },
  after() {},
})

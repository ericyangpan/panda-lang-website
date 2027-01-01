import './toggle-theme.js'
import { setupNavigation } from './navigation.js'

setupNavigation({
  anchors: 'main, section[id]',
  swap(next) {
    for (const selector of ['header .brand', 'main'])
      document.querySelector(selector).replaceWith(next.querySelector(selector))
  },
  after() {},
})

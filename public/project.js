import './toggle-theme.js'
import { setupNavigation } from './navigation.js'

setupNavigation({
  anchors: 'main, section[id]',
  swap(next) {
    document.querySelector('main').replaceWith(next.querySelector('main'))
  },
  after() {},
})

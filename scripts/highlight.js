import { readFileSync } from 'node:fs'
import { createHighlighterCore } from '@shikijs/core'
import { createOnigurumaEngine } from '@shikijs/engine-oniguruma'

const grammar = JSON.parse(readFileSync('vendor/panda.tmLanguage.json', 'utf8'))
const highlighter = await createHighlighterCore({
  engine: createOnigurumaEngine(
    import('@shikijs/engine-oniguruma/wasm-inlined'),
  ),
  langs: [{ ...grammar, name: 'panda' }],
  themes: [],
})
const syntax = highlighter.getLanguage('panda')

// Use TextMate scopes at build time. The site supplies the colors for each
// theme, so the browser needs neither a highlighting runtime nor inline CSS.
const classes = {
  'keyword.control.panda': 'keyword',
  'entity.name.function.panda': 'function',
  'support.function.panda': 'function',
  'support.type.panda': 'type',
  'entity.name.type.panda': 'type',
  'constant.language.panda': 'number',
  'constant.numeric.panda': 'number',
  'constant.character.escape.panda': 'number',
  'invalid.illegal.escape.panda': 'keyword',
  'string.quoted.double.panda': 'string',
  'comment.line.documentation.panda': 'comment',
  'comment.line.number-sign.panda': 'comment',
}

export function highlight(source) {
  let state = null
  return source
    .split('\n')
    .map((line) => {
      const { tokens, ruleStack } = syntax.tokenizeLine(line, state)
      state = ruleStack
      return tokens
        .map(({ startIndex, endIndex, scopes }) => {
          const kind = classes[scopes.at(-1)]
          const text = line
            .slice(startIndex, endIndex)
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
          return kind ? '<span class="' + kind + '">' + text + '</span>' : text
        })
        .join('')
    })
    .join('\n')
}

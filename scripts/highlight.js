export function highlight(source) {
  return source
    .split(/("[^"]*"|\b\w+\b)/g)
    .map((token) => {
      let kind
      if (
        /^(use|pub|type|alias|interface|extend|as|derive|while|mut|if|else|fn|uses|fails|do|try|let|for|in|match)$/.test(
          token,
        )
      )
        kind = 'keyword'
      else if (/^[A-Z]/.test(token)) kind = 'type'
      else if (/^"/.test(token)) kind = 'string'
      else if (/^\d/.test(token)) kind = 'number'
      else if (/^(main|square|print|read_stdin|concat)$/.test(token))
        kind = 'function'
      const safe = token.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
      return kind ? `<span class="${kind}">${safe}</span>` : safe
    })
    .join('')
}

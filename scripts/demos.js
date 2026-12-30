import { execFileSync } from 'node:child_process'
import { readdirSync } from 'node:fs'

const panda = process.env.PANDA || 'panda'
for (const source of readdirSync('examples').filter((file) =>
  file.endsWith('.pnd'),
)) {
  const path = 'examples/' + source
  const output = 'public/demos/' + source.replace(/\.pnd$/, '.wasm')
  execFileSync(panda, ['lint', path], { stdio: 'inherit' })
  execFileSync(panda, ['build', path, '-o', output], { stdio: 'inherit' })
}

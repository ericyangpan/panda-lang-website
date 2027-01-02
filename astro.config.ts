import { defineConfig } from 'astro/config'
import tailwindcss from '@tailwindcss/vite'
import { origin } from './src/lib/site'

export default defineConfig({
  site: origin,
  output: 'static',
  trailingSlash: 'always',
  compressHTML: false,
  build: { inlineStylesheets: 'never' },
  vite: {
    plugins: [tailwindcss()],
    build: {
      cssCodeSplit: false,
      rolldownOptions: {
        output: {
          assetFileNames: asset => asset.names.some(name => name.endsWith('.css'))
            ? 'style.css'
            : '_astro/[name].[hash][extname]',
        },
      },
    },
  },
})

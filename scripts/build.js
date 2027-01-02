// The compiler's release verifier also calls this entry point directly.
import { build } from 'astro'
import { copyFileSync } from 'node:fs'
import { origin, projects, version } from '../src/lib/site.ts'
import { buildBrandAssets } from './brand.js'
import { writeArchiveReceipt } from './archives.js'
import { writeDocs } from './docs.js'
import { buildEditions } from './editions.js'
import { macInstaller } from './mac-install.js'

await build({ logLevel: 'warn' })
buildBrandAssets()
copyFileSync('LICENSE', 'dist/LICENSE.txt')
writeDocs(origin, projects)
buildEditions(origin, version)
writeArchiveReceipt('dist')
// The downloadable installer belongs to the live site, never a pinned edition.
macInstaller('dist')

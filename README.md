# Panda website

[English](https://panda.yangpan.com/) · [简体中文](https://panda.yangpan.com/zh/)

The site is static HTML, CSS and JavaScript. Node.js 24 and npm build both locales from `scripts/content.js` and the Panda programs in `examples/`. The browser runs the bundled WebAssembly modules locally. The site has no server-side compiler.

## Development

```sh
npm ci
npm test
npm run preview
```

`npm run build` generates `dist/`. Only that directory is served. The Inter and JetBrains Mono fonts are self-hosted with their SIL Open Font Licenses in `public/assets/`.

## Examples

The checked-in modules in `public/demos/` are built with Panda 0.22.0. Updates to example source require the compiler on PATH or the `PANDA` environment variable pointing to its executable.

```sh
npm run demos
npm test
```

`public/runtime.js` implements the console and text operations used by these programs. The host only supports the bundled examples. The tests check their output, including Unicode input and integer overflow.

## Production

`npm run deploy` tests, builds and publishes the site to the Cloudflare Worker `panda-lang-website` at `panda.yangpan.com`. A Git push does not trigger deployment.

## Documentation

The English and Simplified Chinese pages under `/docs/`, `/std/`, `/zh/docs/` and `/zh/std/` share an ordered page list in `scripts/docs.js`. Each Markdown file starts with a title and an introductory paragraph. Second-level headings use a matching `{#stable-id}` suffix in both languages. A `{{demo:name}}` block embeds a program from `examples/`. A `{{api:prefix}}` block selects entries by namespace or exact name.

`public/capabilities.json` is the development compiler's public contract catalog from `panda capabilities --json`. `docs/symbols.json` contains the English and Chinese descriptions. The website build does not need the compiler repository. It emits each article as HTML and `index.md`, a local search index per language, `sitemap.xml`, `llms.txt` and `llms-full.txt`.

`npm test` builds the site and checks the links, translations, search targets, API coverage, Markdown exports and WebAssembly examples.

## Standard library

`docs/examples.json` maps each callable symbol to a standalone program and its expected output. The build uses these records for the bilingual API pages, Markdown and `/std/examples.json`. The default command is `panda run example.panda`. Host examples include the required input, grants or HTTP request.

`npm run verify:examples` requires Panda 0.22.0 on PATH or an absolute `PANDA` path. It lints, checks and runs the published examples in temporary directories and compares their output. HTTP examples use a loopback server. Outbound requests use a mock response.

## TODO

- [ ] Publish versioned English and Simplified Chinese developer guides and standard library references for each Panda release, keeping earlier editions available. The first release to support versioned documentation is still undecided.

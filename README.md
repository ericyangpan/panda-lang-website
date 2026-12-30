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

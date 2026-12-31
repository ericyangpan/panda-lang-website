# Panda website

[English](https://dotpanda.dev/) · [简体中文](https://dotpanda.dev/zh/)

Node.js 24 and npm build static HTML, Markdown, CSS, JavaScript and search indexes for both languages. Browser examples run locally in WebAssembly. Only `dist/` is served. The Inter and JetBrains Mono fonts include their SIL Open Font Licenses in `public/assets/`.

## Standalone development

```sh
npm ci
npm test
npm run preview
```

`npm test` builds the site, runs the checked-in WebAssembly modules and checks links, anchors, translations, catalog coverage, example text, command groups, search indexes and recorded input hashes. It requires no compiler checkout. Changes to compiler-facing inputs require a new successful compiler check.

## Authoring

The developer guides live at `/docs/` and `/zh/docs/`. The standard library lives at `/std/` and `/zh/std/`. Both use the page list in `scripts/docs.js`. Articles start with a title and introduction. Use the same `{#stable-id}` on matching second-level headings in both languages.

| Source | Rendered content |
| --- | --- |
| `public/capabilities.json` | Compiler version, API signatures, effects, constraints and the language inventory |
| `docs/symbols.json` | English and Chinese descriptions for every catalog symbol |
| `examples/demos/` | Programs for `{{demo:name}}` and the home page, with input and output pairs in `cases.json` |
| `examples/guides/` | Guide programs, CLI groups and expected diagnostic fields |
| `examples/std/` | One program and one `.stdout` or HTTP `.body` file per callable, inserted with `{{api:prefix}}` |
| `examples/host.json` | Extra arguments, permissions, test files, standard input and loopback requests for host examples |

Use `{{version}}`, `{{guide:name}}` and `{{commands:name}}` for compiler details and code in prose. Reuse the registered program instead of duplicating it in translations. The build also emits `index.md` for every article, `llms.txt`, `llms-full.txt`, `sitemap.xml` and `/std/examples.json`.

For `Array.get`, edit `examples/std/array/get.panda` and `get.stdout`. For `std.text.split`, use `text/split` under the same root. Global functions use `prelude/`. A final `!` becomes `_mut` and `?` becomes `_predicate`. Expected stdout includes the final newline. HTTP bodies are exact. All ordinary programs use `panda run example.panda`. Host commands and their test inputs come from the same fixtures. Outbound requests use a mock response.

## Verifying with a compiler

Use trusted sibling checkouts named `panda-lang`, `panda-lang-tooling` and `panda-lang-website`. Install Node.js 24, npm, Python 3, Rust and a C compiler. These checks require a development compiler that exports language metadata and resolved standard calls. The earlier 0.19.0 compiler uses `.pnd` and cannot check the current examples.

```sh
npm ci
(cd ../panda-lang-tooling && npm ci && npm run setup)
python3 ../panda-lang/tools/check-docs.py
```

The compiler script builds the selected source, verifies the tooling against the compiler's examples, SDK and benchmarks, and runs `panda verify-docs`. A local report in the compiler's `target/docs-verification.json` records all three revisions and working tree flags. For an existing compiler and other tooling paths, use absolute paths.

```sh
export PANDA=/absolute/path/to/panda
export PANDA_TOOLING=/absolute/path/to/panda-lang-tooling
npm run diff:compiler
npm run verify:docs
```

The diff command reports changed signatures, capabilities, language tokens and other fields, including changes within a single compiler version. A nonempty diff exits with status 1. For an intentional upgrade, use `python3 ../panda-lang/tools/check-docs.py --sync` or `npm run sync:compiler`. Update affected grammar rules, translations, sources and expected outputs by hand. Repeat the checks without `--sync` after reviewing the generated changes.

The full check lints, type-checks and runs each standard library program in a temporary directory. The language server resolves the documented call and its source range. The verifier requests hover information at that location and compares the displayed signature, capabilities, failures and constraints with the compiler catalog, including specialized receiver forms. The verifier also rebuilds the WebAssembly modules, compares CLI and browser output, exercises the guide projects, checks the intentional diagnostic and tests incorrect fixtures. Outputs and translations are never regenerated from observed results. The verification record is refreshed only after a successful sync. Its content hashes detect stale inputs in standalone CI.

## Documentation versions

A standalone build serves the current preview at the root, `/next/` and `/v/<compiler>/` in English and Simplified Chinese. It emits self-contained HTML, Markdown, search data, browser demos, catalog, examples and agent indexes for each edition. The shared `/versions.json` registry maps compiler versions to paths. An empty default (`null`) means no stable release has been selected.

The compiler's candidate build reconstructs each selected historical edition from a reviewed website commit and verifies its expected file digest. For an offline preview, build two website checkouts separately, then run `node scripts/archives.js /path/to/previous/dist` in the newer one. The importer verifies the tree against `archive-receipt.json`, preserves old file bytes and rejects conflicts. Use only trusted earlier builds. Run this after `npm test`, which replaces `dist/`.

## Production

Pushes run standalone CI without deploying. The [compiler workflow](https://github.com/panda-prime/panda/actions/workflows/ci.yml) pins the three repositories, verifies the operating systems and produces the candidate artifact.

Use the matching clean compiler and website checkouts, with `panda-lang` next to this repository. Download the trusted candidate from the successful compiler run and extract the whole artifact. Its root contains `evidence/`, `editors/`, `kits/` and `site/`. Verify it locally before deploying.

```sh
npm run deploy -- /path/to/candidate --dry-run
npm run deploy -- /path/to/candidate
```

The deployment checks the compiler and site commits, all kit digests and the staged files. Only the verified `site/` directory is sent to the existing `panda-lang-website` Worker at `dotpanda.dev`. The command never rebuilds the site. A single-host rehearsal requires both `--local` and `--dry-run`. For rollback use the previous verified artifact and its matching checkouts.

The separate `panda-lang-redirect` Worker redirects `panda.yangpan.com` to the same path and query on `https://dotpanda.dev` with HTTP 308. Deploy changes to this redirect with `npx wrangler deploy --config redirect/wrangler.jsonc`. The main site deployment does not update it.

## License

The website code, documentation and examples are available under the [MIT License](LICENSE). The published license is available as [plain text](https://dotpanda.dev/LICENSE.txt). The website artwork and branding are separate from this grant. The [Inter](public/assets/inter-LICENSE.txt) and [JetBrains Mono](public/assets/jetbrains-mono-LICENSE.txt) fonts retain their own licenses.

<h1>
  <a href="https://dotpanda.dev/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/panda-prime/panda/main/docs/brand/panda-dark.svg">
      <img src="https://raw.githubusercontent.com/panda-prime/panda/main/docs/brand/panda.svg" width="244" alt="Panda">
    </picture>
  </a>
</h1>

**English** · [简体中文](README.zh-Hans.md)

This repository contains the source for the **Panda website**, available in [English](https://dotpanda.dev/) and [Simplified Chinese](https://dotpanda.dev/zh-Hans/).

Astro renders the site as static HTML using TypeScript and Tailwind CSS. The build runs on Node.js 24 and npm and generates Markdown and search indexes for both languages. Browser examples run locally in WebAssembly. Static assets are served from `dist/`. The Inter and JetBrains Mono fonts include their SIL Open Font Licenses in `public/assets/`.

The [development dashboard](https://dotpanda.dev/progress/) follows the compiler’s `main` branch across documentation editions. The Worker serves `/api/progress` from the public `progress-data` branch of `panda-prime/panda`. Visible dashboards check for updates every minute. Upstream caching can delay results. The report identifies its commit and Linux workflow run. Release verification is recorded separately in `/ecosystem.json`.

The 1.0 matrix links core contracts to documentation and test filters. Linux checks and matching three-platform evidence are separate. Changed-line coverage counts instrumented lines added or edited since the previous version or push. API comparisons use the latest verified catalog per version and include receiver, signature, overload and contract changes. The check history retains up to 30 completed runs.

## Standalone development

```sh
npm ci
npm test
npm run preview
```

`npm test` checks Astro and TypeScript, builds the site, runs the checked-in WebAssembly modules and checks links, anchors, translations, catalog coverage, example text, command groups, search indexes and recorded input hashes. It requires no compiler checkout. Changes to compiler-facing inputs require a new successful compiler check.

Run the browser tests against the current `dist/` build. Playwright starts a local Wrangler server. On Linux, add `--with-deps` to the install command if the system libraries are missing.

```sh
npx playwright install --only-shell chromium webkit
npm run test:browser
```

The browser suite compares header screenshots and measures the navigation, content and footer across page types in both languages. It also checks search, version links, language switching, the mobile menu, theme persistence and the interactive examples. Set `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome` to use a local Chrome installation.

To run the same checks against the public site, set `PANDA_TEST_URL=https://dotpanda.dev`. The tests verify the script policy and flag third-party scripts that load. A browser blocking the analytics tag inserted by Cloudflare is recorded separately.

### Layout and styling

The pages in `src/pages/` share `src/layouts/Site.astro` and the navigation, search and footer in `src/components/`. TypeScript models in `src/lib/` supply the page data. `src/styles/site.css` defines the Tailwind theme and the shared `wrap` class. The header, main sections and footer share both edges. The desktop layout grows from `75rem` to `90rem` as the viewport grows from `90rem` to `105rem`. Documentation sidebars and code examples use the extra space. Paragraphs retain a shorter line length.

`npm run build` uses `scripts/build.js` to render the Astro pages, generate the Markdown and agent files, and assemble self-contained editions. Browser modules in `public/` load from their own edition. Only the root site offers the current installer.

## Authoring

The developer guides live at `/docs/` and `/zh-Hans/docs/`. The standard library lives at `/std/` and `/zh-Hans/std/`. Both use the page list in `scripts/docs.js`. Articles start with a title and introduction. Use the same `{#stable-id}` on matching second-level headings in both languages.

| Source | Rendered content |
| --- | --- |
| `public/capabilities.json` | Compiler version, API signatures, effects, constraints and the language inventory |
| `docs/symbols.json` | English and Chinese descriptions for every catalog symbol |
| `examples/demos/` | Programs for `{{demo:name}}` and the home page, with input and output pairs in `cases.json` |
| `examples/guides/` | Guide programs, CLI groups and expected diagnostic fields |
| `examples/std/` | One program and one `.stdout` or HTTP `.body` file per callable, inserted with `{{api:prefix}}` |
| `examples/host.json` | Extra arguments, permissions, test files, standard input and loopback requests for host examples |

Use `{{version}}`, `{{guide:name}}` and `{{commands:name}}` for compiler details and code in prose. Reuse the registered program instead of duplicating it in translations. The build emits bilingual articles as `index.md`, plus `sitemap.xml` and `/std/examples.json`. For agents, `llms.txt` provides an English programming guide and topic index. `llms-full.txt` includes all English articles and Cookbook tasks.

For `Array.get`, edit `examples/std/array/get.panda` and `get.stdout`. For `std.text.split`, use `text/split` under the same root. Global functions use `prelude/`. A final `!` becomes `_mut` and `?` becomes `_predicate`. Expected stdout includes the final newline. HTTP bodies are exact. All ordinary programs use `panda run example.panda`. Host commands and their test inputs come from the same fixtures. Outbound requests use a mock response.

## Cookbook

The [task index](examples/cookbook/index.json) owns category order, stable task IDs, titles and summaries in both languages. The site generates `/cookbook/`, `/zh-Hans/cookbook/`, an HTML and Markdown page for each task, and `/cookbook/examples.json` for agents. The same content is available in each new documentation edition.

- For a standard library example, set `api` to the exact catalog symbol. The task inherits the program, host input, invocation and expected output from the existing fixture. Change those files only at their original location.
- For a new program, use a lowercase hyphenated task ID, a related API or guide slug in `see`, and optional host settings in `input`. Use underscores in filenames. For example, `word-count` owns `examples/cookbook/word_count.panda` and `word_count.stdout`. HTTP tasks use an exact `.body` fixture. Write expected results independently.
- Run `PANDA=/absolute/path/to/panda npm run verify:cookbook` with the matching compiler. Each task runs in a fresh directory. The runner checks types, lint, output and any declared file creation or HTTP response. HTTP examples bind to loopback on ephemeral ports.

Both `npm run verify:docs` and `npm run sync:compiler` run this suite. The standalone `npm test` checks published content and recorded inputs. Use the full compiler check to refresh the record after changing a fixture.

## Verifying with a compiler

Use trusted sibling checkouts named `panda`, `tooling` and `website`. Install Node.js 24, npm, Python 3, Rust and a C compiler. These checks require a development compiler that exports language metadata and resolved standard calls.

```sh
npm ci
(cd ../tooling && npm ci && npm run setup)
python3 ../panda/tools/check-docs.py
```

The compiler script builds the selected source, verifies the tooling against the compiler's examples, SDK and benchmarks, and runs `panda verify-docs`. A local report in the compiler's `target/docs-verification.json` records all three revisions and working tree flags. For an existing compiler and other tooling paths, use absolute paths.

```sh
export PANDA=/absolute/path/to/panda
export PANDA_TOOLING=/absolute/path/to/tooling
npm run diff:compiler
npm run verify:docs
```

The diff command reports changed signatures, capabilities, language tokens and other fields, including changes within a single compiler version. A nonempty diff exits with status 1. For an intentional upgrade, use `python3 ../panda/tools/check-docs.py --sync` or `npm run sync:compiler`. Update affected grammar rules, translations, sources and expected outputs by hand. Repeat the checks without `--sync` after reviewing the generated changes.

The full check lints, type-checks and runs each standard library program in a temporary directory. The language server resolves the documented call and its source range. The verifier requests hover information at that location and compares the displayed signature, capabilities, failures and constraints with the compiler catalog, including specialized receiver forms. The verifier also rebuilds the WebAssembly modules, compares CLI and browser output, exercises the guide projects, checks the intentional diagnostic and tests incorrect fixtures. Outputs and translations are never regenerated from observed results. The verification record is refreshed only after a successful sync. Its content hashes detect stale inputs in standalone CI.

## Documentation versions

A standalone build serves the current preview at the root, `/next/` and `/v/<compiler>/` in English and Simplified Chinese. It emits self-contained HTML, Markdown, search data, browser demos, catalog, examples and agent indexes for each edition. The shared `/versions.json` registry maps compiler versions to paths. An empty default (`null`) means no stable release has been selected.

The compiler's candidate build reconstructs each selected historical edition from a reviewed website commit and verifies its expected file digest. For an offline preview, build two website checkouts separately, then run `node scripts/archives.js /path/to/previous/dist` in the newer one. The importer verifies the tree against `archive-receipt.json` and rejects conflicts. For 0.24.0 and 0.25.0, `release/edition-upgrades.json` pins both the original tree and the published tree with `/zh-Hans/` links and aligned page margins. Other archives are copied unchanged. Use only trusted earlier builds. Run this after `npm test`, which replaces `dist/`.

## Production

### Website updates

Use Node 24, npm and a full clone of this repository. Every CI run tests and packages the entire site with archived editions. CI does not deploy. Publish from a clean checkout of the current GitHub `main` commit using the existing Cloudflare credentials.

```sh
npm ci
npm run package:site
npm run deploy -- --dry-run
npm run deploy
```

Each entry in `release/archives.json` pins the final published website commit and tree digest of one archived edition. Retain previous independent previews as well as joint releases. Before advancing the preview, copy the retiring edition's `website` and matching `editions` digest from the deployed `/site.json` and verify the rebuilt tree. For localized editions, `release/edition-upgrades.json` binds the original tree digest to the published digest.

For an independent preview, run `npm run package:site -- --pin-preview /path/to/docs-verification.json` in the clean website checkout used for strict verification. Review and commit `release/preview.json` separately. It records the three tested source revisions and catalog digests. Its website revision identifies the content commit that preceded the metadata update.

`/ecosystem.json` retains the original cross-platform record. `/site.json` identifies the deployed website, documentation preview, installer, Cookbook and archived editions. Both deployment paths stage a complete Worker version. Before upload and activation they check the main revision, production baseline, deployment ID and archive digests. Use `npm run deploy` for all website changes, including dashboard updates. To revert a change, commit its reversal to main and deploy the resulting site.

### macOS installer

The English and Chinese home pages link to the same Apple-notarized package for Apple silicon on macOS 13 or later. Administrator approval installs the command in `/Library/Panda/bin` for all users. A new Terminal window picks up the command through `/etc/paths.d/panda`.

```sh
curl -fsSL https://dotpanda.dev/install.sh | sh
```

The installation script verifies the SHA-256 digest, Developer ID Installer team and Gatekeeper assessment before invoking the macOS Installer. To verify the download without installing anything, run the following command.

```sh
curl -fsSL https://dotpanda.dev/install.sh | sh -s -- --verify-only
```

[Panda Releases](https://github.com/panda-prime/panda/releases) hosts the package and its SHA-256 file. The homepage version links to the release notes. The download button and script use the same versioned asset. After publishing a release, verify the asset and record its version, byte count, signing team and digest in `release/macos/release.json`. When a package or sample source changes, run `node scripts/installer-compatibility.js /path/to/Panda.pkg --write` on macOS. Omit `--write` to check the saved result. The tool checks the package digest and extracts it without installing anything. It runs the bundled compiler's `check` once per distinct demo, API or Cookbook program. Review the exceptions in `release/macos/compatibility.json` and check every sample with the preview compiler. Packaging compares the installer and sample hashes on any platform. It needs no package download.

### Compiler releases

Changes to compiler-facing inputs require a new verified candidate from the [compiler workflow](https://github.com/panda-prime/panda/actions/workflows/ci.yml). The candidate path keeps its separate cross-platform checks.

Use the matching clean compiler and website checkouts, with `panda` next to this repository. Download the trusted candidate from the successful compiler run and extract the whole artifact. Its root contains `evidence/`, `editors/`, `kits/` and `site/`. Verify it locally before deploying.

```sh
npm run deploy -- /path/to/candidate --dry-run
npm run deploy -- /path/to/candidate
```

The candidate must target the current website main commit and preserve all published archives and site sections. The verifier checks the source revisions, all kit digests and the staged files. The deployment stages the verified `site/` with a separate website receipt. A single-host rehearsal requires both `--local` and `--dry-run`.

When the website has advanced since verification, `npm run deploy -- /path/to/candidate --current-site` publishes the current layout and installer with the verified release record. For a rehearsal, append `--dry-run`. This mode requires a cross-platform candidate, a clean checkout of its compiler, and a website commit that descends from the verified site. The checked-in `release/ecosystem.json` must match the candidate, and the installer must match its compiler version. The verified site's prior release record must match production. The full site build checks the compiler inputs, catalogs and historical editions before upload.

After a direct candidate deployment, copy the verified `site/ecosystem.json` to `release/ecosystem.json`. Update `release/archives.json` from the matching compiler pins, remove obsolete preview pins and run the full packaging check before the next website deployment.

A Cloudflare Single Redirect on the `yangpan.com` zone sends HTTP and HTTPS requests for `panda.yangpan.com` to `https://dotpanda.dev` with status 308, preserving the path and query string. The old hostname uses a proxied DNS record and has no Worker binding.

## License

The website code, documentation and examples are available under the [MIT License](LICENSE). The published license is available as [plain text](https://dotpanda.dev/LICENSE.txt). The website artwork and branding are separate from this grant. The GitHub mark comes from [Octicons](https://github.com/primer/octicons) under its [MIT license](public/assets/octicons-LICENSE.txt). The [Inter](public/assets/inter-LICENSE.txt) and [JetBrains Mono](public/assets/jetbrains-mono-LICENSE.txt) fonts retain their own licenses.

Editor marks are from [Simple Icons](https://github.com/simple-icons/simple-icons) (CC0 1.0).

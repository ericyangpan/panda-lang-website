# Projects and builds

These commands use Panda {{version}}. You can [run your first program](/docs/) in the browser without installing anything.

## Check your installation {#install}

Run `panda --version` in your project terminal. It should print `panda {{version}}`. Save source files with the `.panda` extension.

The development preview at `/next/` can change. Bookmark `/v/{{version}}/` for this edition. If a matching compiler or verified kit is unavailable for your platform, use the browser examples.

- For an **offline kit**, check the version, operating system, CPU architecture and SHA-256 against a trusted source. Follow `docs/tooling/installation.md` from the matching compiler revision. Install into a new, dedicated directory and put its `bin` first on `PATH`.
- When **building from source**, pin the exact compiler commit. Preview builds can share a version number.

The Mac installer provides Panda {{macVersion}}. For the `*` parameter separator and constant defaults, use Panda {{version}}. The `v0.25.3` tag predates this syntax. To build the documented preview, read `previewSources.compiler` from `/site.json` and check out that commit in the [Panda repository](https://github.com/panda-prime/panda). Run `cargo build --locked` and select `target/debug/panda` in your terminal and editor.

The site root serves the latest cross-platform verification record at `/ecosystem.json`. Check that `compilerVersion` is `{{version}}` before using `sourceRevisions.compiler` to select a [compiler commit](https://github.com/panda-prime/panda). Each digest in `kits` applies only to the listed operating system and architecture.

## Create an application {#init}

{{commands:create}}

The starter application prints `144`. The entry in `src/main.panda` imports `math.square` from `src/math/square.panda`. `Panda.toml` describes the package and `Panda.lock` pins its resolved dependencies. `--locked` requires a matching lockfile.

To check the standard library, save the [`math.midpoint` example](/std/math/#api-std.math.midpoint) as `example.panda` in a separate directory. Run `panda run example.panda` there. It prints `-2` and `-1` on separate lines.

## Choose a target {#build}

{{commands:build}}

`panda run` uses the embedded WebAssembly host. A standalone Wasm module needs matching Panda imports. Native builds use the local Rust compiler and platform linker. Run trusted programs only.

## Manage packages {#package}

To add CSV support offline, run `panda pkg add csv --sdk` in the project root and add `use csv` to your source. Commit `vendor/csv` with `Panda.toml` and `Panda.lock`. The bundled packages available through `--sdk` are `base64`, `csv`, `hex` and `url`.

`panda init garden_lib --lib` creates a library without an application entry. In a consuming package, `panda pkg add garden_lib --path ../garden_lib` adds a sibling dependency. Git dependencies require `--git` and an explicit commit via `--rev`.

Use `panda pkg fetch --locked` to restore dependencies from the lockfile. `panda pkg lock` updates the lockfile. `panda doc --json` lists the package’s public API.

## Run workers {#workers}

`panda batch --workers 2` runs the entry independently for each UTF-8 input line. It releases output in order if all invocations succeed. `panda serve --listen 127.0.0.1:8080` gives an HTTP service a fresh request context each time. Check the corresponding entry with `panda verify --host batch` or `panda verify --host serve`.

## Roll back a kit {#rollback}

For an installation managed by `tools/distribute.py`, use `status` to list installed versions. Run `rollback` with the same `--prefix` to activate the highest installed version below the current one. Recheck `panda --version`, restart the [language server](/docs/editor/#lsp) and use the documentation for that version.

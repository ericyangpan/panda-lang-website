# Projects and builds

These commands use Panda {{version}}. You can [run your first program](/docs/) in the browser without installing anything.

## Check your installation {#install}

Run `panda --version` in the project terminal. For this guide, expect `panda {{version}}` and use `.panda` files. Panda 0.19.0 uses `.pnd`. Renaming a file cannot add missing APIs such as [`math.midpoint`](/std/math/#api-std.math.midpoint).

When migrating, check every source file in the application, its dependencies and its tests. Compare the number of tests before and after migration. The current compiler skips any tests left in `.pnd` files.

The development preview at `/next/` can change. Bookmark `/v/{{version}}/` for this edition. If a matching compiler or verified kit is unavailable for your platform, use the browser examples.

- For an **offline kit**, check the version, operating system, CPU architecture and SHA-256 against a trusted source. Follow `docs/tooling/installation.md` from the matching compiler revision. Install into a new, dedicated directory and put its `bin` first on `PATH`.
- When **building from source**, pin the exact compiler commit. Preview builds can share a version number.

The site root serves the current preview manifest at `/ecosystem.json`. Check that `compilerVersion` is `{{version}}` before using `sourceRevisions.compiler` to select a [compiler commit](https://github.com/ericyangpan/panda-lang). Each digest in `kits` applies only to the listed operating system and architecture.

## Create an application {#init}

{{commands:create}}

The starter application prints `144`. The entry in `src/main.panda` imports `math.square` from `src/math/square.panda`. `Panda.toml` describes the package and `Panda.lock` pins its resolved dependencies. `--locked` requires a matching lockfile.

To check the standard library, save the [`math.midpoint` example](/std/math/#api-std.math.midpoint) as `example.panda` in a separate directory. Run `panda run example.panda` there. It prints `-2` and `-1` on separate lines.

## Choose a target {#build}

{{commands:build}}

`panda run` uses the embedded WebAssembly host. A standalone Wasm module needs matching Panda imports. Native builds use the local Rust compiler and platform linker. Run trusted programs only.

## Manage packages {#package}

`panda init garden_lib --lib` creates a library without an application entry. In a consuming package, `panda pkg add garden_lib --path ../garden_lib` adds a sibling dependency. Git dependencies require `--git` and an explicit commit via `--rev`.

Use `panda pkg fetch --locked` to restore dependencies from the lockfile. `panda pkg lock` updates the lockfile. `panda doc --json` lists the package’s public API.

## Run workers {#workers}

`panda batch --workers 2` runs the entry independently for each UTF-8 input line. It releases output in order if all invocations succeed. `panda serve --listen 127.0.0.1:8080` gives an HTTP service a fresh request context each time. Check the corresponding entry with `panda verify --host batch` or `panda verify --host serve`.

## Roll back a kit {#rollback}

For an installation managed by `tools/distribute.py`, use `status` to list installed versions. Run `rollback` with the same `--prefix` to activate the highest installed version below the current one. Recheck `panda --version`, restart the [language server](/docs/editor/#lsp) and use the documentation for that version.

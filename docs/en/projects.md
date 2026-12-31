# Projects and builds

These commands use the Panda 0.22.0 development CLI. The compiler is not yet available for public download. You can run the [browser examples](/docs/) without installing it.

## Create an application {#init}

```sh
panda init garden
cd garden
panda verify
panda run --locked
```

The starter application prints `144`. The entry in `src/main.panda` imports `math.square` from `src/math/square.panda`. `Panda.toml` describes the package and `Panda.lock` pins its resolved dependencies. `--locked` requires a matching lockfile.

## Choose a target {#build}

```sh
panda build --locked --target wasm -o garden.wasm
panda build --locked --target native -o garden
```

`panda run` uses the embedded WebAssembly host. A standalone Wasm module needs matching Panda imports. Native builds use the local Rust compiler and platform linker. Run trusted programs only.

## Manage packages {#package}

`panda init garden_lib --lib` creates a library without an application entry. In a consuming package, `panda pkg add garden_lib --path ../garden_lib` adds a sibling dependency. Git dependencies require `--git` and an explicit commit via `--rev`.

Use `panda pkg fetch --locked` to restore dependencies from the lockfile. `panda pkg lock` updates the lockfile. `panda doc --json` lists the package’s public API.

## Run workers {#workers}

`panda batch --workers 2` runs the entry independently for each UTF-8 input line. It releases output in order if all invocations succeed. `panda serve --listen 127.0.0.1:8080` gives an HTTP service a fresh request context each time. Check the corresponding entry with `panda verify --host batch` or `panda verify --host serve`.

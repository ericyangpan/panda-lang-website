# Editor and formatting

Use the project’s Panda compiler for diagnostics, signatures and navigation. Editor extensions have their own versions. This guide targets Panda {{version}}.

## Check the compiler {#version}

Run `panda --version` and `panda capabilities --json` with the compiler configured in your editor. [Check the project terminal](/docs/projects/#install) for the same version and capabilities. If the results differ, set the absolute path to the project’s compiler and restart the server. A new extension alone cannot upgrade a project from `.pnd` to `.panda`.

In VS Code, set `panda.server.path` to the absolute compiler path. Language services start only in trusted workspaces. In Neovim, you can set `vim.g.panda_executable` to an absolute path before enabling Panda.

Before sending document text, both clients check the server identity, Panda version, incremental sync, UTF-16 positions, hover and completion. If any check fails, static highlighting remains available. Restart language services after switching compilers.

## Configure a client {#lsp}

| Setting | Value |
| --- | --- |
| File pattern | `*.panda` |
| Language ID | `panda` |
| Command | `panda lsp --stdio` |
| Transport | Standard input and output |

Open `src/main.panda` in the [sample project](/docs/projects/#init). Hover over `square` for its signature. Go to definition opens the declaration in the math module. The server uses open buffers, including unsaved changes.

## Syntax and semantic highlighting {#highlighting}

[Panda editor tools](https://github.com/ericyangpan/panda-lang-tooling) include installation instructions for each editor. The Panda grammar recognizes keywords, literals and comments in `.panda` files. VS Code and JetBrains use TextMate rules. Neovim and Zed use Tree-sitter.

For semantic highlighting, use a client that supports `textDocument/semanticTokens/full`. Check the server’s `initialize` response for support before sending requests. If unavailable, keep syntax highlighting and use the local compiler for [diagnostics](/docs/diagnostics/).

## Preview formatting {#format}

{{commands:editor}}

`fmt` changes layout. `fix` can also remove unused imports and redundant effect markers on pure calls. Omit `--dry-run` to apply the edits. Editor formatting returns a whole-document edit to the client.

## Map a position {#positions}

LSP ranges count UTF-16 code units. Diagnostic data retains the original UTF-8 byte offsets. Convert against the same document revision before highlighting non-ASCII text.

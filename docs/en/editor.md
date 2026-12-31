# Editor and formatting

Connect a language server client to the development compiler for diagnostics, signatures and source navigation.

## Configure a client {#lsp}

| Setting | Value |
| --- | --- |
| File pattern | `*.panda` |
| Language ID | `panda` |
| Command | `panda lsp --stdio` |
| Transport | Standard input and output |

Open `src/main.panda` in the [sample project](/docs/projects/). Hover over `square` for its signature. Go to definition opens the declaration in the math module. The server uses open buffers, including unsaved changes.

## Syntax and semantic highlighting {#highlighting}

[Panda editor tools](https://github.com/ericyangpan/panda-lang-tooling) include installation instructions for each editor. The Panda grammar recognizes keywords, literals and comments in `.panda` files. VS Code and JetBrains use TextMate rules. Neovim and Zed use Tree-sitter.

For semantic highlighting, connect a client that supports `textDocument/semanticTokens/full` to the development compiler. In VS Code, set `panda.server.path` to the absolute path of the compiler if it is missing from PATH. The extension starts the language server only in trusted workspaces. Syntax highlighting also works with `panda.server.enabled` set to `false`.

## Preview formatting {#format}

{{commands:editor}}

`fmt` changes layout. `fix` can also remove unused imports and redundant effect markers on pure calls. Omit `--dry-run` to apply the edits. Editor formatting returns a whole-document edit to the client.

## Map a position {#positions}

LSP ranges count UTF-16 code units. Diagnostic data retains the original UTF-8 byte offsets. Convert against the same document revision before highlighting non-ASCII text.

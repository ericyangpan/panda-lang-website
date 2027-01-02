# Source and syntax

Panda source is UTF-8. Use a lowercase `.panda` extension. A file contains declarations, and an application starts with a private, zero-argument `fn main()` returning `Unit`.

## Layout {#layout}

Start top-level declarations in column one. Indent a block with spaces and align siblings. The formatter uses two spaces per level. A logical newline ends a statement or header. Parentheses allow a parameter or argument list to span lines. In a wrapped declaration, put `*,` on its own line at the same depth as the parameters.

`#` begins a line comment. `##` attaches documentation to the next declaration. Names use NFC identity. A visible binding cannot be shadowed.

## Declarations {#forms}

| Form | Meaning |
| --- | --- |
| `let x = 1`, `mut n = 0`, `const limit = 4` | Immutable binding, mutable binding, compile-time constant |
| `fn f(x: Int) -> Int` | Ordinary parameter and success type |
| `type`, `alias` | New identity, existing identity |
| `extend`, `extend type` | Instance and type-level behavior |
| `interface`, `interface type` | Instance and type-level requirements |
| `errors`, `effects`, `restrictions` | Named groups for contract clauses |

## Function body {#body}

A block function lists optional `fails`, `uses` and `forbids` clauses before statements. A single expression may follow `=>`. A method reads the receiver through `@`. Use `?` for a predicate and `!` for a method that mutates its receiver.

## Patterns and loops {#patterns}

A `match` arm uses `pattern -> expression` or an indented block after the arrow. Name each outer variant. `Err(_)` ignores the payload of an error. Nested patterns must cover every case. `continue` starts another iteration and `break` skips the natural `else` exit.

# Values and types

Choose a binding by asking which changes the rest of the program should be allowed to make.

## Copy an array {#bindings}

{{demo:values}}

The two lengths are `3` and `4`. `let` keeps the original binding read-only. `mut` makes the second binding writable. Appending to the copy keeps the original value intact, even when the compiler shares storage internally.

## Choose a type {#types}

| Type | Use |
| --- | --- |
| `Int` | Signed 64-bit integers with checked arithmetic |
| `Bool` | `true` or `false` |
| `String` | UTF-8 text |
| `Array[T]` | Ordered elements of one type |
| `Map[K, V]` | Values indexed by a key |
| `Unit` | Successful completion without a payload |

## Constants and writes {#constants}

`const dozen = 3 * 4` evaluates at compile time. An overflow here is a compile error. An operation on ordinary `Int` values can instead return a recoverable failure.

An assignment needs an existing writable binding. A method ending in `!` can modify its receiver. For a nested write, every field along the path must also permit mutation.

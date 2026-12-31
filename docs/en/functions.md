# Functions and labels

A signature tells you how to spell the call, which values it accepts and what it returns on success.

## Call a function {#call}

{{demo:calls}}

`_ x` makes the first argument positional. In `than y`, the caller writes `than:` and the body reads `y`. Both branches of `if` yield an `Int`. The last expression supplies the return value, here `8`.

## Match the label {#labels}

| Parameter | Call argument | In the body |
| --- | --- | --- |
| `width: Int` | `width: 8` | `width` |
| `_ width: Int` | `8` | `width` |
| `to width: Int` | `to: 8` | `width` |
| `mut width: Int` | `width: mut size` | `width` |

Supply arguments in declaration order. A mutable argument needs a writable location. Two overlapping writes in the same call are invalid.

## Return a value {#return}

A single expression can follow `=>`, as in `fn identity(_ n: Int) -> Int => n`. An omitted result means `Unit`. A predicate ending in `?` promises a `Bool` on success. It can still declare failures.

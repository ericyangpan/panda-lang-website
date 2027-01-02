# Functions and labels

A signature tells you how to spell the call, which values it accepts and what it returns on success.

## Call a function {#call}

{{demo:calls}}

The first argument can be `8` or `x: 8`. The `*` makes the next label mandatory. In `than y`, the caller writes `than:` and the body reads `y`. Both branches of `if` yield an `Int`. The last expression supplies the return value, here `8`.

## Match the label {#labels}

| Parameter | Call argument | In the body |
| --- | --- | --- |
| `width: Int` | `8` or `width: 8` | `width` |
| `*, width: Int` | `width: 8` | `width` |
| `*, to width: Int` | `to: 8` | `width` |
| `*, mut width: Int` | `width: mut size` | `width` |

Supply arguments in declaration order. A single `*` starts the part of a signature that requires labels. Write it only in the declaration. Record constructors require labels for all supplied fields. A mutable argument needs a writable location. Two overlapping writes in the same call are invalid.

## Omit a default {#defaults}

In `fn wait(host: String, *, port: Int = 443, timeout: Int = 30)`, the call `wait("example", timeout: 60)` keeps port 443. To omit a default in the middle, supply the next argument by label. No placeholder is needed. Supplied expressions run from left to right.

Only read-only parameters can have defaults. Defaults use compile-time constants and form a continuous suffix. Once a parameter has a default, all following parameters need one too.

## Return a value {#return}

A single expression can follow `=>`, as in `fn identity(n: Int) -> Int => n`. An omitted result means `Unit`. A predicate ending in `?` promises a `Bool` on success. It can still declare failures.

# Effects and contracts

A function can compute a value, fail or interact with the outside world. Its signature describes these possibilities separately.

## Clause order {#order}

Write each optional clause once, in this order. Separate multiple names in a clause with commas.

| Clause | What it promises | If omitted |
| --- | --- | --- |
| `fails Overflow` | Which errors may escape | All recoverable errors handled |
| `uses Console` | Which capabilities may be required | No external effects |
| `forbids HeapAlloc` | Which resource operations are forbidden | No such guarantee |

A function without `uses` can still modify a `mut` argument or a `!` receiver. An external capability and write access are independent.

Contract groups expand to their members. A public function may declare `fails Issues` using the private group `errors Issues = Overflow`. Callers see `Overflow`. They cannot import `Issues`, and a group cannot hide a private error in a public signature.

## Read a call {#calls}

In `try do read_stdin()`, `do` marks a call requiring `Console`. The outer `try` propagates `InputError`. A caller can handle the failure with `match` and still needs the capability. See [the greeting](/docs/input/#run).

## Grant access {#grants}

`uses FileSystem.Read` describes a requirement. The host decides which file can be read on each run. A grant for one file does not authorize another. See [host operations](/std/host/) for command examples.

## Limit allocation {#cost}

`forbids HeapAlloc` requires the compiler to prove the restriction for all paths, including calls. A memory profile describes one execution and cannot establish that guarantee.

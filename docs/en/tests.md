# Testing and verification

In the [garden project](/docs/projects/#init), keep a test beside the function it exercises. The runner discovers functions beginning with `test_`.

## Add a case {#case}

Add this function to `src/math/square.panda`. A fixed test takes no parameters and returns `Unit`.

```panda
fn test_negative_input()
  match square(-3)
    Ok(value) -> assert(value == 9)
    Err(_) -> assert(false)
```

A passing test completes normally and executes at least one assertion. An unchecked branch reports `unchecked`. Inspect the failing assertion location when a case reports `assertionFailed`.

## Generate cases {#properties}

A `test_` function with immutable `Int` or `Bool` parameters requests generated inputs. Use a seed to reproduce the sequence. Each case starts with a fresh assertion count.

```sh
panda test --seed 42 --json
panda verify --json
```

## Check a change {#verify}

`panda check` checks language rules. `panda lint` checks conventions such as naming and unused imports. `panda verify` checks the locked project, runs lint and tests, and leaves source files untouched. Inspect individual stage statuses when a prerequisite fails.

## Test documentation {#examples}

A fenced `panda` block inside a declaration’s `##` comments can contain executable assertions. The block sees the module’s public names and has its own scope. Reading documentation does not execute it.

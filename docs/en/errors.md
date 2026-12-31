# Recoverable errors

The square of 12 fits in an integer. The square of the largest integer does not. Both calls can use the same function.

## Check a square {#square}

{{demo:square}}

The first call prints `144`. The second prints `Overflow` and completes normally because the caller handled the error.

## Propagate one layer {#try}

`fails Overflow` permits this failure to leave `square`. `try (x * x)` extracts the successful value or exits with the failure. Each checked operation introduces its own boundary. For `x * x + 1`, bind `let y = try (x * x)` before evaluating `try (y + 1)`.

## Handle the result {#match}

`match` opens the result into `Ok(value)` and `Err(problem)`. Use `_` when the payload is irrelevant. A stored fallible result must be handled or forwarded on each normal path. `discard` can drop a successful value but cannot handle failure.

When only the outcome matters, use the [Result predicates](/std/collections/#api-Result.ok-predicate). If the success value is another `Result`, handle the outer result with `match` or `try` first.

A custom error type can group payload-free cases. `fail` exits with a specific error. Use [function contracts](/docs/contracts/) to tell callers which errors can escape.

# Control flow

Use `if` for a condition, `match` for a set of cases and a loop to repeat work. Indentation delimits each block.

## Visit each element {#for}

{{demo:loop}}

The loop binds one fruit per iteration. Arrays keep element order. A map visits keys in first insertion order, even after replacing an existing value.

## Repeat while true {#while}

{{demo:countdown}}

The output stops after `1`. The subtraction is checked before the assignment. A failed subtraction leaves `n` unchanged and `try` propagates the failure.

## Join branches {#branches}

An `if` that produces a value needs an `else`. Every normal branch must yield a compatible type. A `match` must cover every possible case, as in [optional lookup](/docs/collections/#lookup).

`and` and `or` short-circuit at runtime. The compiler still checks both operands. A value-producing `loop` can exit with a break value. A value-producing `for` or `while` also needs an `else` for natural termination.

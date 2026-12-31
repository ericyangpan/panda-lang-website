# Numbers and validation

Choose an arithmetic operation by deciding what should happen when the exact answer cannot be represented.

## Divide integers {#division}

{{demo:ratio}}

`6 / 2` succeeds with `3`. `7 / 2` produces `InexactDivision`. The program prints its own message in the error branch. Division by zero has a separate failure, `DivisionByZero`.

`//` rounds toward negative infinity. A nonzero remainder from `%` has the divisor’s sign. For example, `-5 // 2` gives `-3` and `-5 % 2` gives `1`.

## Restrict an integer {#range}

{{demo:validate}}

`0..=100` includes both endpoints. The constructor checks each ordinary integer at runtime. `72` succeeds and `101` produces `Invalid[Percent]`. A type alias preserves identity. Use `type` to introduce a distinct domain.

## Select a representation {#representation}

`Int` is signed and 64 bits wide. `Float` uses binary64. `Decimal` supports 34 digits and a scale from 0 to 34. Exact decimal division can fail. Implicit conversions must be lossless. A conversion requiring rounding needs an explicit policy or can fail with `PrecisionLoss`.

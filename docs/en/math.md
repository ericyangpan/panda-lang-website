# Math and scalar types

Import `std.math` for operations such as greatest common divisors, powers and reductions. Check the failure set before composing operations.

## Sum a list {#sum}

`try math.sum([2, 3, 5])` yields `10`. Its caller must allow `Overflow` or handle the result with `match`. `math.gcd` can also overflow because the positive magnitude of `Int.min` is outside the range of `Int`.

## std.math {#math}

Array reductions process elements in order. Intermediate results must also fit.

For integer quotients, `//` rounds down and `math.ceil_div` rounds up. Use `math.round_div_even` for the nearest integer, with ties going to the even neighbor. For −5 divided by 2, these give −3, −2 and −2 respectively. Both functions accept signed integers without converting them to floating point.

{{api:std.math}}

## Built-in values {#types}

These types are available from the prelude in every source file.

{{api:Bool,Decimal,Float,Int,Unit}}

## Arithmetic failures {#errors}

Match the failure or allow it to propagate through the enclosing function.

{{api:Overflow,InexactDivision,DivisionByZero,NonFinite,PrecisionLoss,Bounds}}

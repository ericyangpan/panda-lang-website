# Expressions and operators

Expressions produce values. Consume each non-`Unit` result by binding, returning, passing, matching or explicitly discarding it.

## Evaluation order {#order}

Arguments evaluate from left to right in declaration order. Parentheses group expressions. Comparisons bind more tightly than `and`, then `or`, then pipelines. For example, `n > 0 and n < 10` compares twice unless the first test fails.

## Operators {#operators}

| Syntax | Behavior |
| --- | --- |
| `+`, `-`, `*` | Checked integer arithmetic, including negation |
| `/`, `//`, `%` | Exact integer division, floor division, remainder |
| `==`, `!=` | Equality and inequality |
| `<`, `<=`, `>`, `>=` | Ordered comparisons |
| `try`, `do` | Propagate one failure layer, mark an effectful call |
| `as` | Select an implemented interface view |

## Pipelines and closures {#pipelines}

`value |> f($)` evaluates the input once. Each stage must use `$` exactly once as an argument or receiver. Labels, `try`, `do` and mutation markers stay explicit.

`let above = fn(n: Int) => n > minimum` binds a local closure. It captures the current value of `minimum`. Reassigning the original binding later does not change the captured value.

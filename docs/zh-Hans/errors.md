# 可恢复的错误

12 的平方在整数范围内，最大整数的平方则超出范围。两次调用可以共用一个函数。

## 检查平方运算 {#square}

{{demo:square}}

第一次调用打印 `144`，第二次打印 `Overflow`。调用方处理了错误，程序正常结束。

## 逐层传递 {#try}

`fails Overflow` 允许这种失败从 `square` 传出。`try (x * x)` 提取成功值，失败时退出并传递错误。每个受检查的运算都需要单独处理。计算 `x * x + 1` 时，先写 `let y = try (x * x)`，再求 `try (y + 1)`。

## 处理结果 {#match}

`match` 将结果分成 `Ok(value)` 和 `Err(problem)`。不需要其中的数据时用 `_`。保存下来的结果必须在每条正常路径上处理或转交。`discard` 可以丢弃成功值，无法处理失败。

只需判断成败时，可以使用 [Result 的状态查询](/zh-Hans/std/collections/#api-Result.ok-predicate)。若返回的成功值本身也是一个 `Result`，先用 `match` 或 `try` 处理外层结果。

自定义错误类型可以包含多个不携带数据的分支。`fail` 以指定错误退出。通过[函数契约](/zh-Hans/docs/contracts/)说明可能传给调用方的错误。

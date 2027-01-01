# 数学与标量类型

导入 `std.math` 后可以计算最大公约数、乘方与归约。组合多个操作前先查看失败集合。

## 数组求和 {#sum}

`try math.sum([2, 3, 5])` 得到 `10`。调用方要允许 `Overflow`，或者改用 `match` 处理结果。`math.gcd` 也可能溢出，因为 `Int.min` 对应的正数超出了 `Int` 范围。

## std.math {#math}

数组归约按元素顺序进行，中间结果也要在可表示范围内。

整数相除时，`//` 向下取整，`math.ceil_div` 向上取整。`math.round_div_even` 取最近的整数，恰好居中时取偶数。以 −5 除以 2 为例，三种方式的结果依次为 −3、−2 和 −2。两个函数都直接处理有符号整数，无需转换为浮点数。

{{api:std.math}}

## 内置值类型 {#types}

每个源文件都可以直接使用这些预声明类型。

{{api:Bool,Decimal,Float,Int,Unit}}

## 算术失败 {#errors}

通过模式匹配处理失败，或在当前函数中允许失败传出。

{{api:Overflow,InexactDivision,DivisionByZero,NonFinite,PrecisionLoss,Bounds}}

# 数学与标量类型

导入 `std.math` 后可以计算最大公约数、乘方与归约。组合多个操作前先查看失败集合。

## 数组求和 {#sum}

`try math.sum([2, 3, 5])` 得到 `10`。调用方要允许 `Overflow`，或者改用 `match` 处理结果。`math.gcd` 也可能溢出，因为 `Int.min` 对应的正数超出了 `Int` 范围。

## std.math {#math}

数组归约按元素顺序进行，中间结果也要在可表示范围内。

{{api:std.math}}

## 内置值类型 {#types}

每个源文件都可以直接使用这些预声明类型。

{{api:Bool,Decimal,Float,Int,Unit}}

## 算术失败 {#errors}

通过模式匹配处理失败，或在当前函数中允许失败传出。

{{api:Overflow,InexactDivision,DivisionByZero,NonFinite,PrecisionLoss,Bounds}}

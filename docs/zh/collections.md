# 集合与可选值

索引可能不存在，整段计算仍然可以继续。`Option[T]` 用 `Some(value)` 或 `None` 表示这两种情况。

## 查找元素 {#lookup}

{{demo:lookup}}

索引从零开始。第一次查找打印 `Lin`，第二次没有找到，打印 `Guest`。也可以简写为 `names.get(i).value_or("Guest")`。即使值存在，备用表达式也会求值。

## 选择集合 {#choose}

- `Array[T]` 保存序列。用 `append!` 添加一项，用 `pop!` 取出末项。
- `Map[String, Int]()` 创建空映射。`get` 能区分键缺失与值为零。
- 导入 `use std.collections` 后可调用 `collections.unique([2, 1, 2])`。结果按元素首次出现的顺序排列，得到 `[2, 1]`。

## Array {#array}

数组方法的索引从零开始。名称末尾的 `!` 要求接收者可写。

{{api:Array}}

## Map {#map}

先调用 `keys()` 和 `values()` 再修改映射，以保持键值位置对应。

{{api:Map}}

## Option 与 Result {#option}

可选值表示有无，结果则可以保留失败原因。

{{api:Option,Result}}

## Buffer 与 View {#buffer}

视图在最后一次使用前保持对来源的读取权。

{{api:Buffer,View}}

## std.collections {#sets}

集合操作接受数组，每个入选元素保留其首次出现的位置。

{{api:std.collections}}

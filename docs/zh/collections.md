# 集合与可选值

索引可能不存在，整段计算仍然可以继续。`Option[T]` 用 `Some(value)` 或 `None` 表示这两种情况。

## 查找元素 {#lookup}

{{demo:lookup}}

索引从零开始。第一次查找打印 `Lin`，第二次没有找到，打印 `Guest`。也可以简写为 `names.get(i).value_or("Guest")`。即使值存在，备用表达式也会求值。

## 选择集合 {#choose}

- `Array[T]` 保存序列。用 `append!(value)` 追加并保留原值，用 `push!(take value)` 转移所有权，用 `pop!()` 取出末项。
- `Map[String, Int]()` 创建空映射。`get` 能区分键缺失与值为零。
- 导入 `use std.collections` 后可调用 `collections.unique([2, 1, 2])`。结果按元素首次出现的顺序排列，得到 `[2, 1]`。

## Array {#array}

数组方法的索引从零开始。名称末尾的 `!` 要求接收者可写。用 `slice` 获取独立数组，用 `view` 借用一段只读区间。

`append!` 要求元素可复制。执行 `packets.push!(take packet)` 后，不能再读取原来的 `packet`。临时值也要标记转移，例如 `packets.push!(take Buffer(3, 7))`。

`Array[Buffer[Int]]` 独占其中的缓冲区，支持 `length()`、`push!`、`pop!`、`truncate!` 和 `clear!`。可以直接匹配 `pop!()` 的返回值。如果先保存到变量 `saved`，就用 `match take saved` 取出缓冲区。空数组返回 `None`。

{{api:Array}}

## Map {#map}

用 `key_at` 或 `value_at` 读取单个位置。键按首次插入的顺序排列。修改值会保留位置，删除键再插入会将它移到末尾。

{{api:Map}}

## Option 与 Result {#option}

可选值表示有无，结果则保留失败原因。只关心成败时用 `ok?` 或 `err?`，需要读取成功值或错误时用 `match`。

{{api:Option,Result}}

## Buffer 与 View {#buffer}

视图在最后一次使用前保持对来源的读取权。

{{api:Buffer,View}}

## std.collections {#sets}

用 `unique?` 检查键是否都不重复，用 `duplicates` 按首次出现的顺序列出重复的键。对已按 `T.before?` 排序的数组，`lower_bound` 和 `upper_bound` 给出相等元素所在区间的起点和终点。两个查找函数都不会检查数组是否有序。

用 `min_index` 或 `max_index` 查找极值的位置，只需遍历一次，无需预先排序。两者都按 `T.before?` 比较，索引从零开始。若已有两个有序数组，`merge_sorted` 一次遍历就能合并，且不会检查输入是否有序。并列时，左侧数组的元素排在前面，各数组内部的原有顺序保持不变。

{{api:std.collections}}

# JSON 编解码

导入 `std.json`。`json.decode` 的类型实参决定预期的数据结构和数字表示。

## 解码数组 {#decode}

`try json.decode[Array[Int]]("[2,3]")` 得到数组 `[2, 3]`。在调用方的 `fails` 中列出 `json.DecodeError`。出错的元素会保留路径，`$[1]` 表示第二个元素。

## 派生记录编解码器 {#derive}

将程序保存为一个新项目的 `src/main.panda`。解码时会填入缺省端口，程序先打印 `8080`，再输出编码后的配置。

{{guide:settings}}

两个方向都需要显式实现。派生要求字段公开，解码还要求公开构造器。解码器为缺失的 `port` 填入 `8080`，拒绝把显式的 `null` 当作整数，也拒绝重复键和未知键。

没有默认值的可选字段缺失时得到 `None`，显式 `null` 也映射到 `None`。编码 `None` 时会保留这个键并写入空值。

## std.json {#json}

为每种记录类型分别选择编码和解码能力。

{{api:std.json}}

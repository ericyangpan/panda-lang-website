# 文本与路径

Panda 使用 UTF-8 保存字符串。计数或遍历前，先选择字节、Unicode 标量或字素簇。

## 度量字符串 {#length}

对于 `"熊猫"`，`bytes().length()` 得到 `6`，`scalars().count()` 和 `graphemes().count()` 都得到 `2`。带组合重音符的字母可能含两个标量，但只有一个字素簇。相等判断与子串搜索都精确比较 UTF-8 表示。

## 拆分列表 {#split}

导入 `std.text`，在声明了 `fails text.TextError` 的函数中调用 `try text.split("tea,pear", by: ",")`。分隔符按字面匹配。使用 `try text.join(parts, with: ",")` 在元素之间插入逗号。参见[可运行的 concat 示例](/zh-Hans/docs/input/)。

## String {#string}

以下方法直接用于字符串值，无需导入。

{{api:String}}

## std.text {#text}

使用 `std.text` 处理 Unicode 空白、字面匹配、分割、拼接和数字格式化。`parse_int_radix` 和 `from_int_radix` 共享 `base:` 参数。解析时允许正负号，格式化时使用小写字母。

价格等需要精确表示的数值用 `parse_decimal`，允许舍入的测量值用 `parse_float`。两者都接受 ASCII 数字、可选的正负号和 `e-2` 这样的可选指数。小数点两侧都要有数字。首尾空白、数字后缀、`NaN` 和 `Infinity` 都会导致 `text.TextError`。

{{api:std.text}}

## std.path {#path}

`path.stem("photos/panda.jpg")` 返回 `"panda"`。这些操作处理路径字符串，不会打开文件。

所有宿主都将正斜杠和反斜杠视为路径分隔符。只有 `normalize` 会化简 `.` 和 `..`。相对路径开头无法抵消的 `..` 会保留，绝对路径则止于根目录，UNC 路径以共享目录为根。相对路径化简后若没有剩余分量，返回 `.` 或原有盘符前缀。

路径化简不会解析符号链接，也不会授予文件访问权限。[文件授权](/zh-Hans/std/host/#grants)必须与传给宿主的路径完全一致。

{{api:std.path}}

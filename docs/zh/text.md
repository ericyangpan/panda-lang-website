# 文本与路径

Panda 使用 UTF-8 保存字符串。计数或遍历前，先选择字节、Unicode 标量或字素簇。

## 度量字符串 {#length}

对于 `"熊猫"`，`bytes().length()` 得到 `6`，`scalars().count()` 和 `graphemes().count()` 都得到 `2`。带组合重音符的字母可能含两个标量，但只有一个字素簇。相等判断与子串搜索都精确比较 UTF-8 表示。

## 拆分列表 {#split}

导入 `std.text`，在声明了 `fails text.TextError` 的函数中调用 `try text.split("tea,pear", by: ",")`。分隔符按字面匹配。使用 `try text.join(parts, with: ",")` 在元素之间插入逗号。参见[可运行的 concat 示例](/zh/docs/input/)。

## String {#string}

以下方法直接用于字符串值，无需导入。

{{api:String}}

## std.text {#text}

使用 `std.text` 处理 Unicode 空白、字面匹配、分割、拼接和数字格式化。`parse_int_radix` 和 `from_int_radix` 共享 `base:` 参数。解析时允许正负号，格式化时使用小写字母。

{{api:std.text}}

## std.path {#path}

`path.stem("photos/panda.jpg")` 返回 `"panda"`。这些操作处理路径字符串，不会打开文件。

{{api:std.path}}

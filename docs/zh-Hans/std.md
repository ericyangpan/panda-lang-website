# 标准库

按模块浏览 Panda 的内置类型和标准库函数。也可以打开搜索，输入 `Array.get` 或 `std.text.split` 直接查看签名和用法。

## 集合与数据 {#data}

- [数组](/zh-Hans/std/collections/#array) · [映射](/zh-Hans/std/collections/#map) · [可选值与结果](/zh-Hans/std/collections/#option) · [缓冲区与视图](/zh-Hans/std/collections/#buffer)
- [std.collections](/zh-Hans/std/collections/#sets) 用于排序、去重、计数和集合运算。
- [std.json](/zh-Hans/std/json/#json) 在 Panda 值与 JSON 字符串之间转换。

## 文本与数字 {#values}

- [String](/zh-Hans/std/text/#string) 按字节、Unicode 标量或字素簇读取字符串。
- [std.text](/zh-Hans/std/text/#text) 用于拆分、拼接、查找与格式转换。
- [std.path](/zh-Hans/std/text/#path) 处理路径字符串，不访问文件系统。
- [std.math](/zh-Hans/std/math/#math) 提供数值运算。另见[标量类型](/zh-Hans/std/math/#types)和[算术错误](/zh-Hans/std/math/#errors)。

## 输入与宿主访问 {#host}

- [控制台与 std.io](/zh-Hans/std/host/#console) 读取输入、打印结果。
- [std.env 与 std.fs](/zh-Hans/std/host/#files) 访问参数、环境变量和文件。
- [std.time](/zh-Hans/std/host/#time) 解析时间戳、格式化时间、读取时钟。
- [std.http 与 std.net](/zh-Hans/std/host/#network) 处理 HTTP 请求或发出网络请求。

## 读懂签名 {#contracts}

`!` 表示方法需要可写的接收者，`?` 常用于返回布尔值的判断。`fails` 列出可能的失败，`uses` 列出需要的能力。初次使用 Panda 可以先阅读[开发文档](/zh-Hans/docs/)。

## 运行示例 {#examples}

每个函数和方法都附有完整程序和预期结果。先[核对本机编译器版本](/zh-Hans/docs/projects/#install)，确认是 Panda {{version}}。在空目录中将代码保存为 `example.panda`，执行 `panda run example.panda`。涉及宿主操作时，请使用示例下方的命令。[示例索引](/std/examples.json)按符号名提供源码、运行命令和预期结果。

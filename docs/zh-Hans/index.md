# 第一个 Panda 程序

无需安装即可在浏览器里试用 Panda {{version}}。这些示例已编译成 WebAssembly，在你的设备上运行。

## 打印问候语 {#hello}

点击**运行**，程序会向控制台输出一行文字。

{{demo:first}}

输出应为 `Hello, Panda!`。

## 读懂这三行 {#read}

- `fn main()` 定义程序入口。空括号表示它不接收参数。
- `uses Console` 声明函数需要控制台能力。删掉它，打印调用就无法通过编译器检查。
- `do print(...)` 执行这次交互。双引号界定一个 `String`，缩进把这条语句放在 `main` 里面。

## 在本地运行 {#local}

先用 `panda --version` [核对编译器版本](/zh-Hans/docs/projects/#install)。如果是 Panda {{version}}，在空目录里把代码保存为 `first.panda`，然后在该目录执行 `panda run first.panda`。输出应与浏览器里的一样。

想试试由两个源文件组成的程序，可以[创建项目](/zh-Hans/docs/projects/#init)并运行测试。

## 接下来读什么 {#next}

[从输入读取名字](/zh-Hans/docs/input/)，让程序向你问好。想看 Panda 如何处理过大的数，可以运行[平方示例](/zh-Hans/docs/errors/#square)。

查找函数时，可以搜索 `Array.get` 或浏览[标准库](/zh-Hans/std/)。接入工具时，请先[选择匹配的 Markdown 文档与 API 目录](/zh-Hans/docs/agents/#version)。

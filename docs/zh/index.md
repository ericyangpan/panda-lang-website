# 第一个 Panda 程序

在浏览器里运行一个完整的 Panda 程序。每个示例都由 Panda 0.22.0 编译成 WebAssembly，在你的设备上执行。

## 打印问候语 {#hello}

点击**运行**，程序会向控制台输出一行文字。

{{demo:first}}

输出应为 `Hello, Panda!`。你可以复制源码，保存为 `first.pnd`。编译器仍在内部开发，浏览器可以直接运行本指南附带的程序。

## 读懂这三行 {#read}

- `fn main()` 定义程序入口。空括号表示它不接收参数。
- `uses Console` 声明函数需要控制台能力。删掉它，打印调用就无法通过编译器检查。
- `do print(...)` 执行这次交互。双引号界定一个 `String`，缩进把这条语句放在 `main` 里面。

## 接下来读什么 {#next}

[从输入读取名字](/zh/docs/input/)，让程序向你问好。想看 Panda 如何处理过大的数，可以运行[平方示例](/zh/docs/errors/#square)。

查找函数时，可以搜索 `Array.get` 或浏览[标准库](/zh/docs/collections/)。工具可以从 [Markdown 索引](/llms.txt)读取文档。

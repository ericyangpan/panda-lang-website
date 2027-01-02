# 模块与可见性

包的根模块是 `src/`。每个子目录形成独立的模块。目录决定哪些文件可以共享私有声明。

## 名称解析 {#names}

```text
garden/
  Panda.toml
  Panda.lock
  src/
    main.panda
    math/
      square.panda
```

在 `main.panda` 中写 `use math.square` 会把函数导入该文件。同目录的另一个文件需声明自己的导入。标准模块使用保留的 `std` 命名空间。独立文件也可以导入标准模块。

## 选择可见性 {#visibility}

| 声明 | 可访问范围 |
| --- | --- |
| `fn square` | 定义所在的模块 |
| `pkg fn square` | 同一个包 |
| `pub fn square` | 导入它的包 |

子模块不能自动访问父模块的私有名字。把声明移到其他目录会改变它的限定名。扩展写在定义该类型的模块内。

顶层的 `pub` 和 `pkg` 只能用于包。单文件脚本的顶层声明省略可见性修饰。无论是包还是单文件脚本，程序入口都写成私有的 `fn main()`。

## 构造记录 {#construct}

公开类型、字段和构造器的可见性分别控制。`pub init` 开放构造。按声明顺序提供字段标签，只有默认值允许时才省略字段。示例见 [JSON 编解码](/zh-Hans/std/json/#derive)。

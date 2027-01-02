# 效应与契约

函数可以计算值、失败或与外界交互。函数签名分别描述这些行为。

## 子句顺序 {#order}

以下可选子句按顺序书写，每种最多一次。同一个子句内的多个名字用逗号分隔。

| 子句 | 声明内容 | 省略时 |
| --- | --- | --- |
| `fails Overflow` | 允许传出的错误 | 必须处理所有可恢复错误 |
| `uses Console` | 可能需要的外部能力 | 无外部效应 |
| `forbids HeapAlloc` | 禁止的资源操作 | 不提供此类保证 |

没有 `uses` 的函数仍可修改 `mut` 参数或 `!` 方法的接收者。外部能力与写权限互相独立。

契约分组按成员展开。公开函数可以在 `fails Issues` 中使用私有分组 `errors Issues = Overflow`。调用者看到的是 `Overflow`，不能导入 `Issues`。分组也不能把私有错误类型藏在公开签名中。

## 读懂调用 {#calls}

在 `try do read_stdin()` 中，`do` 标明调用需要 `Console`，外层 `try` 传递 `InputError`。调用方也可以用 `match` 处理失败，仍然需要声明该能力。参见[问候程序](/zh-Hans/docs/input/#run)。

## 授予访问权限 {#grants}

`uses FileSystem.Read` 描述读取需求。每次运行时由宿主决定允许读取哪个文件，一项授权只覆盖指定文件。命令示例见[宿主操作](/zh-Hans/std/host/)。

## 限制分配 {#cost}

`forbids HeapAlloc` 要求编译器证明所有路径都符合限制，包括被调用的代码。内存分析记录单次执行，不能证明所有路径都符合要求。

# 测试与验证

在 [garden 项目](/zh/docs/projects/#init)中，测试可以和被测函数放在一起。运行器会发现以 `test_` 开头的函数。

## 添加用例 {#case}

将这个函数添加到 `src/math/square.panda`。固定用例没有参数，返回 `Unit`。

```panda
fn test_negative_input()
  match square(-3)
    Ok(value) -> assert(value == 9)
    Err(_) -> assert(false)
```

通过的测试需要正常结束，并至少执行一次断言。没有执行断言的分支报告 `unchecked`。出现 `assertionFailed` 时，查看失败断言的位置。

## 生成用例 {#properties}

如果 `test_` 函数带有不可变的 `Int` 或 `Bool` 参数，运行器会生成输入。用种子重现输入序列。每个用例独立统计断言次数。

```sh
panda test --seed 42 --json
panda verify --json
```

## 验证改动 {#verify}

`panda check` 检查语言规则。`panda lint` 检查命名、未使用的导入等规范。`panda verify` 针对锁定的项目执行检查、规范检查和测试，不修改源文件。前置步骤失败时查看各阶段状态。

## 测试文档 {#examples}

声明的 `##` 文档注释中可以放置标记为 `panda` 的代码块，包含可执行断言。每块都有独立作用域，可以访问模块公开的名字。阅读文档不会触发执行。

# 编程智能体工作流

修改调用前先查明准确的标签和要求。开发版命令行工具可以用带版本号的 JSON 回答这两个问题。

## 查找契约 {#lookup}

```sh
panda capabilities Array.get --json
panda capabilities std.text.split --json
```

`Array.get` 是查询键。接收者为 `Array[T]`，调用写作 `items.get(index)`。返回类型 `Option[T]` 要求处理缺失情况。`additionalForms` 给出了特化接收者和其他参数形式。

没有本地编译器时可读取[能力目录](/capabilities.json)。其中列出标准导入和部分内置符号。项目声明和运行时授权需要分别检查。

## 评估修改范围 {#inspect}

在 [garden](/zh/docs/projects/#init) 内运行下列命令。`--refs` 列出引用，`--impact` 追踪受影响的调用方和测试。

```sh
panda inspect square --refs --json
panda inspect square --impact --json
panda check --json
panda verify --json
```

对于 `inspect` 和 `diff`，`ok: true` 与 `checked: false` 同时出现表示分析不完整。确认改动前还需要完整检查。扩大公开的 `uses` 或 `fails` 之前应复查调用方。

## 读取纯文本文档 {#markdown}

[llms.txt](/llms.txt) 提供双语索引。每页都有 Markdown 链接。[llms-full.txt](/llms-full.txt) 包含两种语言的完整文档、程序源码和 API 签名。

用同一符号名查询[标准库示例](/std/examples.json)和 [API 目录](/capabilities.json)，先核对编译器版本。每个示例都有完整源码、运行命令和预期输出。HTTP 示例还包含在另一个终端发出的请求和预期响应正文。

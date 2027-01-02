# 编程智能体工作流

项目能调用哪些接口，以工作区实际使用的编译器为准。本指南适用于 Panda {{version}}。

## 匹配工作区版本 {#version}

1. 用项目实际使用的编译器执行 `panda --version` 和 `panda capabilities --json`。检查 `ok` 和 `compiler`。若报告包含 `language.sourceExtension`，也要核对源文件后缀。整数 `version` 表示 JSON 格式版本。
2. 从站点根目录读取一次 `/versions.json`。找到 `versions[].version` 与编译器版本一致的条目，后续请求都使用该条目的 `path`。本版路径为 `/v/{{version}}/`。开发预览路径 `/next/` 的内容会更新。`default` 为 `null` 表示尚未列出默认发行版。
3. 比较所需接口的契约，包括 `fails`、`uses`、`forbids` 和约束。同一个预览版本号可能对应多次构建。目录有差异时，以本地编译器为准。

若本地无法查询，说明哪些能力尚未验证，切勿用官网最新目录补齐。如果网站没有对应版本的文档，继续使用本地查询和[诊断](/zh-Hans/docs/diagnostics/)。

## 查找契约 {#lookup}

只知道函数短名时，运行 `panda capabilities --find join`。比较 [path.join](/zh-Hans/std/text/#api-std.path.join) 和 [text.join](/zh-Hans/std/text/#api-std.text.join) 的参数类型与标签，再决定导入哪个模块。

{{commands:lookup}}

`Array.get` 是查询键。接收者为 `Array[T]`，调用写作 `items.get(index)`。返回类型 `Option[T]` 要求处理缺失情况。`additionalForms` 给出了特化接收者和其他参数形式。

查询 `problem.path()` 时，接收者决定查询键。用 `std.json.DecodeError` 查找[解码错误路径](/zh-Hans/std/json/#api-std.json.DecodeError.path)，用 `std.json.EncodeError` 查找[编码错误路径](/zh-Hans/std/json/#api-std.json.EncodeError.path)。

目录收录标准导入和部分内置符号。项目声明和运行时授权需要分别检查。

## 评估修改范围 {#inspect}

在 [garden](/zh-Hans/docs/projects/#init) 内运行下列命令。`--refs` 列出引用，`--impact` 追踪受影响的调用方和测试。

{{commands:inspect}}

对于 `inspect` 和 `diff`，`ok: true` 与 `checked: false` 同时出现表示分析不完整。确认改动前还需要完整检查。扩大公开的 `uses` 或 `fails` 之前应复查调用方。

要保护名为 `eligible?` 的规则，运行 `panda review BASELINE --project DIR --protect 'eligible?'`。`BASELINE` 是单独保存的可信基线，`DIR` 是待检查的项目目录。两者的根包名称须一致，且各自的锁文件须与依赖匹配。命令会重放基线测试。即使测试全部通过，规则本身或其依赖的定义发生变化也会要求复核。

## 读取纯文本文档 {#markdown}

同一版本下的 [llms.txt](/llms.txt) 是面向智能体的英文入门指南，介绍如何编写和验证 Panda 代码。可以按需打开其中的 Markdown 链接，也可以读取 [llms-full.txt](/llms-full.txt) 获取完整英文文档、API 签名和编程实例。

用同一符号名查询 [API 目录](/capabilities.json) `/v/{{version}}/capabilities.json` 和[示例索引](/std/examples.json) `/v/{{version}}/std/examples.json`，核对两份文件的 `compiler` 是否与工作区一致。每个示例都提供源码、运行命令和预期输出。HTTP 示例还列出了在另一个终端发送请求的命令和预期响应正文。

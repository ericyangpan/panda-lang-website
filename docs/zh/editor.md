# 编辑器与格式化

使用项目的 Panda 编译器查看诊断、签名和源码位置。编辑器扩展有独立的版本号。本指南适用于 Panda {{version}}。

## 核对编译器 {#version}

用编辑器配置的编译器执行 `panda --version` 和 `panda capabilities --json`，再[与项目终端核对](/zh/docs/projects/#install)。若两边使用的编译器不同，请指定项目编译器的绝对路径，重启语言服务器。只更新扩展无法将 `.pnd` 项目升级为 `.panda` 项目。

在 VS Code 中，把 `panda.server.path` 设为编译器的绝对路径。扩展只在受信任的工作区启动语言服务器。在 Neovim 中，可以先设置 `vim.g.panda_executable` 的绝对路径，再启用 Panda 语言服务器。

这两个客户端在发送文件内容前先核对服务器身份、Panda 版本、增量同步、UTF-16 位置、悬停和补全能力。版本或能力不匹配时仍可使用静态语法高亮。更换编译器后，重启语言服务。

## 配置客户端 {#lsp}

| 设置 | 值 |
| --- | --- |
| 文件模式 | `*.panda` |
| 语言 ID | `panda` |
| 命令 | `panda lsp --stdio` |
| 传输 | 标准输入和输出 |

打开[示例项目](/zh/docs/projects/#init)里的 `src/main.panda`。悬停在 `square` 上查看签名，跳转到定义会打开 math 模块中的声明。服务器使用已打开的缓冲区，包括尚未保存的修改。

## 语法与语义高亮 {#highlighting}

[Panda 编辑器工具仓库](https://github.com/ericyangpan/panda-lang-tooling)提供了各编辑器的安装说明。Panda 的语法规则能识别 `.panda` 文件中的关键字、字面量和注释。VS Code 和 JetBrains 使用 TextMate 规则，Neovim 和 Zed 使用 Tree-sitter。

语义高亮需要客户端支持 `textDocument/semanticTokens/full`。发送请求前，请从服务器的 `initialize` 响应确认它也支持此功能。如果不支持，可以保留语法高亮，并用本地编译器查看[诊断](/zh/docs/diagnostics/)。

## 预览格式化 {#format}

{{commands:editor}}

`fmt` 调整排版。`fix` 还能移除未使用的导入和纯调用上多余的效应标记。去掉 `--dry-run` 即可应用修改。编辑器格式化会把整份文档的编辑结果交给客户端。

## 转换位置 {#positions}

LSP 范围以 UTF-16 代码单元计数，诊断数据保留原始 UTF-8 字节偏移。高亮非 ASCII 文本时应以同一版文档进行换算。

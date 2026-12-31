# 编辑器与格式化

将支持语言服务器协议的编辑器连接到开发版编译器，即可查看诊断、签名和源码位置。

## 配置客户端 {#lsp}

| 设置 | 值 |
| --- | --- |
| 文件模式 | `*.panda` |
| 语言 ID | `panda` |
| 命令 | `panda lsp --stdio` |
| 传输 | 标准输入和输出 |

打开[示例项目](/zh/docs/projects/)里的 `src/main.panda`。悬停在 `square` 上查看签名，跳转到定义会打开 math 模块中的声明。服务器使用已打开的缓冲区，包括尚未保存的修改。

## 语法与语义高亮 {#highlighting}

[Panda 编辑器工具仓库](https://github.com/ericyangpan/panda-lang-tooling)提供了各编辑器的安装说明。Panda 的语法规则能识别 `.panda` 文件中的关键字、字面量和注释。VS Code 和 JetBrains 使用 TextMate 规则，Neovim 和 Zed 使用 Tree-sitter。

需要语义高亮时，将支持 `textDocument/semanticTokens/full` 的客户端连接到开发版编译器。若 VS Code 找不到编译器，可将 `panda.server.path` 设为编译器的绝对路径。扩展只在受信任的工作区启动语言服务器。将 `panda.server.enabled` 设为 `false` 后，仍可使用语法高亮。

## 预览格式化 {#format}

{{commands:editor}}

`fmt` 调整排版。`fix` 还能移除未使用的导入和纯调用上多余的效应标记。去掉 `--dry-run` 即可应用修改。编辑器格式化会把整份文档的编辑结果交给客户端。

## 转换位置 {#positions}

LSP 范围以 UTF-16 代码单元计数，诊断数据保留原始 UTF-8 字节偏移。高亮非 ASCII 文本时应以同一版文档进行换算。

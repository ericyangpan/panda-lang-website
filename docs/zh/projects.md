# 项目与构建

本页命令适用于 Panda {{version}}。你也可以直接在浏览器中[运行第一个程序](/zh/docs/)，无需安装。

## 核对本地安装 {#install}

在项目终端执行 `panda --version`。本指南对应的输出是 `panda {{version}}`，源文件使用 `.panda` 后缀。Panda 0.19.0 使用 `.pnd`。只改后缀无法补齐旧版缺少的接口，例如 [`math.midpoint`](/zh/std/math/#api-std.math.midpoint)。

从旧版迁移时，检查应用、依赖和测试目录中的每个源文件，并对比迁移前后的测试数量。遗漏的 `.pnd` 测试不会被当前版本发现。

开发预览路径 `/next/` 的内容会更新。收藏 `/v/{{version}}/` 可固定到本版文档。如果你的平台还没有匹配的编译器或经过验证的安装包，可以先运行浏览器示例。

- 使用**离线开发包**时，请从可信渠道核对版本、操作系统、处理器架构和 SHA-256。按对应编译器源码中的 `docs/tooling/installation.md` 安装到新建的专用目录，将其中的 `bin` 放在 `PATH` 首位。
- **从源码构建**时，请固定到对应的编译器提交。同一预览版本号可能对应多次构建。

当前预览的验证清单在站点根目录 `/ecosystem.json`。先确认 `compilerVersion` 为 `{{version}}`，再从 `sourceRevisions.compiler` 查找[编译器源码](https://github.com/ericyangpan/panda-lang)对应的提交。`kits` 中的校验值仅适用于列出的操作系统和处理器架构。

## 创建应用 {#init}

{{commands:create}}

初始应用打印 `144`。`src/main.panda` 中的入口从 `src/math/square.panda` 导入 `math.square`。`Panda.toml` 描述包，`Panda.lock` 固定解析后的依赖。`--locked` 要求锁文件与项目一致。

要检查标准库，可以在单独的目录里将 [`math.midpoint` 示例](/zh/std/math/#api-std.math.midpoint)保存为 `example.panda`。在该目录执行 `panda run example.panda`，程序应分两行打印 `-2` 和 `-1`。

## 选择目标 {#build}

{{commands:build}}

`panda run` 使用内置 WebAssembly 宿主。独立 Wasm 模块需要匹配的 Panda 导入。原生构建使用本地 Rust 编译器和平台链接器。只运行可信程序。

## 管理包 {#package}

`panda init garden_lib --lib` 创建一个没有应用入口的库。在使用方的包内，通过 `panda pkg add garden_lib --path ../garden_lib` 添加同级目录依赖。Git 依赖需要 `--git` 和通过 `--rev` 指定的提交。

用 `panda pkg fetch --locked` 按锁文件恢复依赖，用 `panda pkg lock` 更新锁文件。`panda doc --json` 列出包的公开 API。

## 运行并发任务 {#workers}

`panda batch --workers 2` 为每行 UTF-8 输入独立运行入口，全部成功后按顺序输出。`panda serve --listen 127.0.0.1:8080` 每次为 HTTP 服务提供新的请求上下文。使用 `panda verify --host batch` 或 `panda verify --host serve` 检查相应入口。

## 回滚离线开发包 {#rollback}

若使用 `tools/distribute.py` 管理安装，先用 `status` 查看已安装的版本，再用相同的 `--prefix` 执行 `rollback`，切换到比当前版本低、且版本号最接近的已安装版本。重新执行 `panda --version`，重启[语言服务器](/zh/docs/editor/#lsp)，并切换到对应版本的文档。

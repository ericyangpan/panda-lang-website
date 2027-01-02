# 项目与构建

本页命令适用于 Panda {{version}}。你也可以直接在浏览器中[运行第一个程序](/zh-Hans/docs/)，无需安装。

## 核对本地安装 {#install}

在项目终端运行 `panda --version`，确认输出为 `panda {{version}}`。源文件使用 `.panda` 后缀。

开发预览路径 `/next/` 的内容会更新。收藏 `/v/{{version}}/` 可固定到本版文档。如果你的平台还没有匹配的编译器或经过验证的安装包，可以先运行浏览器示例。

- **下载预编译版本。** [Panda {{macVersion}} 发布页](https://github.com/panda-prime/panda/releases/tag/v{{macVersion}})提供 Apple 芯片 Mac 的系统安装包，以及适用于 x86-64 的 Linux 和 Windows 离线开发包。下载后请用同名的 `.sha256` 文件校验。Mac 安装包需要 macOS 13 或更高版本，安装时需管理员授权。
- **安装离线开发包。** 按对应编译器源码中的 `docs/tooling/installation.md` 安装到新建的专用目录，将其中的 `bin` 放在 `PATH` 首位。
- **从源码构建。** 同一预览版本号可能对应多次构建。在站点根目录的 `/site.json` 中找到 `previewSources.compiler`，在 [Panda 仓库](https://github.com/panda-prime/panda) 中切换到该提交，执行 `cargo build --locked`，然后在终端和编辑器中选择 `target/debug/panda`。

跨平台验收记录位于站点根目录的 `/ecosystem.json`。先确认 `compilerVersion` 为 `{{version}}`，再从 `sourceRevisions.compiler` 查找对应的源码提交。`kits` 中的摘要用于校验 ZIP 开发包。校验已签名的 Mac 安装包时，请使用发布页上的 `.pkg.sha256` 文件。

## 创建应用 {#init}

{{commands:create}}

初始应用打印 `144`。`src/main.panda` 中的入口从 `src/math/square.panda` 导入 `math.square`。`Panda.toml` 描述包，`Panda.lock` 固定解析后的依赖。`--locked` 要求锁文件与项目一致。

要检查标准库，可以在单独的目录里将 [`math.midpoint` 示例](/zh-Hans/std/math/#api-std.math.midpoint)保存为 `example.panda`。在该目录执行 `panda run example.panda`，程序应分两行打印 `-2` 和 `-1`。

## 选择目标 {#build}

{{commands:build}}

`panda run` 使用内置 WebAssembly 宿主。独立 Wasm 模块需要匹配的 Panda 导入。Mac 安装包已包含 LLVM 和原生链接器。Linux 和 Windows 上的原生构建依赖见 `docs/tooling/installation.md`。只运行可信程序。

## 管理包 {#package}

要离线添加 CSV 支持，在项目根目录运行 `panda pkg add csv --sdk`，再用 `use csv` 导入。将 `vendor/csv` 与 `Panda.toml`、`Panda.lock` 一同提交。`--sdk` 支持编译器随附的四个包，即 `base64`、`csv`、`hex` 和 `url`。

`panda init garden_lib --lib` 创建一个没有应用入口的库。在使用方的包内，通过 `panda pkg add garden_lib --path ../garden_lib` 添加同级目录依赖。Git 依赖需要 `--git` 和通过 `--rev` 指定的提交。

用 `panda pkg fetch --locked` 按锁文件恢复依赖，用 `panda pkg lock` 更新锁文件。`panda doc --json` 列出包的公开 API。

## 运行并发任务 {#workers}

`panda batch --workers 2` 为每行 UTF-8 输入独立运行入口，全部成功后按顺序输出。`panda serve --listen 127.0.0.1:8080` 每次为 HTTP 服务提供新的请求上下文。使用 `panda verify --host batch` 或 `panda verify --host serve` 检查相应入口。

## 回滚离线开发包 {#rollback}

若使用 `tools/distribute.py` 管理安装，先用 `status` 查看已安装的版本，再用相同的 `--prefix` 执行 `rollback`，切换到比当前版本低、且版本号最接近的已安装版本。重新执行 `panda --version`，重启[语言服务器](/zh-Hans/docs/editor/#lsp)，并切换到对应版本的文档。

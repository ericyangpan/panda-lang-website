# 项目与构建

本页命令使用 Panda 0.22.0 开发版命令行工具。编译器尚未开放下载。[浏览器示例](/zh/docs/)无需安装即可运行。

## 创建应用 {#init}

```sh
panda init garden
cd garden
panda verify
panda run --locked
```

初始应用打印 `144`。`src/main.panda` 中的入口从 `src/math/square.panda` 导入 `math.square`。`Panda.toml` 描述包，`Panda.lock` 固定解析后的依赖。`--locked` 要求锁文件与项目一致。

## 选择目标 {#build}

```sh
panda build --locked --target wasm -o garden.wasm
panda build --locked --target native -o garden
```

`panda run` 使用内置 WebAssembly 宿主。独立 Wasm 模块需要匹配的 Panda 导入。原生构建使用本地 Rust 编译器和平台链接器。只运行可信程序。

## 管理包 {#package}

`panda init garden_lib --lib` 创建一个没有应用入口的库。在使用方的包内，通过 `panda pkg add garden_lib --path ../garden_lib` 添加同级目录依赖。Git 依赖需要 `--git` 和通过 `--rev` 指定的提交。

用 `panda pkg fetch --locked` 按锁文件恢复依赖，用 `panda pkg lock` 更新锁文件。`panda doc --json` 列出包的公开 API。

## 运行并发任务 {#workers}

`panda batch --workers 2` 为每行 UTF-8 输入独立运行入口，全部成功后按顺序输出。`panda serve --listen 127.0.0.1:8080` 每次为 HTTP 服务提供新的请求上下文。使用 `panda verify --host batch` 或 `panda verify --host serve` 检查相应入口。

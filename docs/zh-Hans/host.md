# 输入与宿主访问

在源码中声明所需能力，启动可信程序时向宿主传入授权。每项授权只对当前运行生效。

## 匹配请求 {#grants}

| 调用 | 能力 | 命令行授权 |
| --- | --- | --- |
| `fs.read("a.txt")` | `FileSystem.Read` | `--allow-read a.txt` |
| `fs.read_bytes("packet.bin")` | `FileSystem.Read` | `--allow-read packet.bin` |
| `fs.list("data")` | `FileSystem.Read` | `--allow-list data` |
| `fs.create("out", data: bytes)` | `FileSystem.Write` | `--allow-create out` |
| `env.value("REGION")` | `Environment` | `--allow-env REGION` |
| `time.unix_millis()` | `Clock` | `--allow-clock` |

文件名要精确匹配。列举目录不会授予读取其中各文件的权限。创建文件时目标已存在会失败。用 `--` 将宿主选项与传给应用的参数分开。

## 控制台与输入 {#console}

整段读取和逐行读取共用一个游标。

{{api:Console,print,read_stdin,InputError,std.io}}

## 文件与环境 {#files}

读取、列举目录和创建文件需要分别授权。用 `fs.read` 读取 UTF-8 文本，用 `fs.read_bytes` 读取二进制数据并得到 `Buffer[Byte]`。两者都需要与路径精确匹配的读取授权，文件大小上限均为 16 MiB。

{{api:Arguments,Environment,FileSystem,std.env,std.fs}}

## 时间 {#time}

格式化、解析和日历计算都使用传入的时间戳。只有 `unix_millis` 读取当前时钟。`unix_days` 和 `weekday` 均按 UTC 计算。

用 `unix_days` 和 `millis_of_day` 拆分时间戳，再用 `from_unix_days` 还原。Unix 纪元前一毫秒属于第 −1 天，当天偏移量为 86,399,999 毫秒。已知年月日时可直接调用 `from_date`。两种构造方式都接受 0 到 86,399,999 的毫秒偏移量，结果超出 `Int` 范围时报告 `Overflow`。

{{api:Clock,std.time}}

## HTTP 与网络 {#network}

`std.net` 用于发出请求。可使用 `--allow-http` 授予对精确 URL 的 GET 权限，或使用 `--mock-network` 提供本地响应。`std.http` 为 `panda serve` 托管的服务提供请求和响应操作。

{{api:Http,Network,std.http,std.net}}

## 原生调用与资源 {#native}

调用原生适配器需要运行时权限。堆分配可以在编译时施加限制。

{{api:Native,NativeError,HeapAlloc}}

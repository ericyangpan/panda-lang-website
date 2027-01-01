# Input and host access

Declare capabilities in source. Pass grants to the host when launching a trusted program. The grants apply to that invocation.

## Match the request {#grants}

| Call | Capability | CLI grant |
| --- | --- | --- |
| `fs.read("a.txt")` | `FileSystem.Read` | `--allow-read a.txt` |
| `fs.read_bytes("packet.bin")` | `FileSystem.Read` | `--allow-read packet.bin` |
| `fs.list("data")` | `FileSystem.Read` | `--allow-list data` |
| `fs.create("out", data: bytes)` | `FileSystem.Write` | `--allow-create out` |
| `env.value("REGION")` | `Environment` | `--allow-env REGION` |
| `time.unix_millis()` | `Clock` | `--allow-clock` |

File names must match exactly. Listing a directory grants no access to its files. Creation fails if the target exists. Adding `--` separates options from arguments passed to the application.

## Console and input {#console}

The whole-stream reader and the line reader share a cursor.

{{api:Console,print,read_stdin,InputError,std.io}}

## Files and environment {#files}

Use separate grants for reading, listing and creating files. For UTF-8 text use `fs.read`. For binary data use `fs.read_bytes`, which returns a `Buffer[Byte]`. Both readers require the same exact path grant and accept files up to 16 MiB.

{{api:Arguments,Environment,FileSystem,std.env,std.fs}}

## Time {#time}

Formatting, parsing and calendar calculations use the timestamp you provide. Only `unix_millis` reads the clock. `unix_days` and `weekday` both use UTC.

Split a timestamp with `unix_days` and `millis_of_day`, then use `from_unix_days` to recover it. One millisecond before the epoch belongs to day −1 at offset 86,399,999. To start from a calendar date instead, use `from_date`. Both constructors take an offset from 0 through 86,399,999 and report `Overflow` if the result falls outside `Int`.

{{api:Clock,std.time}}

## HTTP and networking {#network}

`std.net` makes outbound requests. Supply either `--allow-http` with the exact URL for a GET or `--mock-network` with a local response. `std.http` supplies the request and response operations for a service hosted by `panda serve`.

{{api:Http,Network,std.http,std.net}}

## Native calls and resources {#native}

Native adapter calls require runtime permission. Heap allocation can be restricted at compile time.

{{api:Native,NativeError,HeapAlloc}}

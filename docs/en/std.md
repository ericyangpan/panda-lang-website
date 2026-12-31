# Standard library

Browse Panda’s built-in types and standard modules, or search for a symbol such as `Array.get` or `std.text.split` to see its signature and usage.

## Collections and data {#data}

- [Arrays](/std/collections/#array) · [Maps](/std/collections/#map) · [Options and results](/std/collections/#option) · [Buffers and views](/std/collections/#buffer)
- [std.collections](/std/collections/#sets) sorts, removes duplicates, counts values and performs set operations.
- [std.json](/std/json/#json) converts between Panda values and JSON strings.

## Text and numbers {#values}

- [String](/std/text/#string) exposes bytes, Unicode scalars and grapheme clusters.
- [std.text](/std/text/#text) splits, joins, searches and formats text.
- [std.path](/std/text/#path) handles paths without accessing the file system.
- [std.math](/std/math/#math) provides numeric operations. See also [scalar types](/std/math/#types) and [arithmetic errors](/std/math/#errors).

## Input and host access {#host}

- [Console and std.io](/std/host/#console) read input and print results.
- [std.env and std.fs](/std/host/#files) access arguments, environment variables and files.
- [std.time](/std/host/#time) parses timestamps, formats dates and reads the clock.
- [std.http and std.net](/std/host/#network) handle HTTP requests and make outbound requests.

## Reading signatures {#contracts}

A trailing `!` requires a writable receiver. A trailing `?` usually marks a boolean query. `fails` lists possible failures and `uses` lists required capabilities. New to Panda? Start with the [developer docs](/docs/).

## Running examples {#examples}

Each function and method includes a complete program with its expected result. After [checking your compiler version](/docs/projects/#install) against Panda {{version}}, save the program as `example.panda` in an empty directory and run `panda run example.panda`. For host operations, use the commands shown below the code. The [example catalog](/std/examples.json) pairs each symbol with its source, invocation and expected result.

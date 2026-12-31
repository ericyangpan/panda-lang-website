# Read a name

Use standard input to turn the fixed greeting into a personal one. Try `Ada`, `熊猫` or an empty name.

## Try a different input {#run}

{{demo:hello}}

Entering `Ada` prints `Hello, Ada`. The input field supplies exactly the text you enter, without a trailing newline. The text stays in this tab.

## Follow the data {#data}

1. `use std.text` imports the text module into this file. The local name is `text`.
2. `do read_stdin()` reads the remaining UTF-8 input. `try` passes an `InputError` to the caller if reading fails. Otherwise `let` binds the resulting string to `name`.
3. `text.concat` joins the prefix and the name. It can fail with `text.TextError`, so the function lists both possible failures.
4. `print` writes the completed greeting. Neither `let` binding can be reassigned.

## Read one line at a time {#lines}

For a stream, import `std.io` and use `try do io.read_line()`. A blank line gives `Some("")`. End of input gives `None`. Whole-stream reads have a 16 MiB limit. Line reads apply the limit to each line separately.

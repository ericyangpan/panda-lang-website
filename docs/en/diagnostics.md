# JSON diagnostics

Use the diagnostic code and kind to identify an error. Display the message to a person. Its wording can change.

## A missing capability {#example}

Save this deliberately incomplete example as `broken.panda` and run `panda check broken.panda --json`.

{{guide:broken}}

The first diagnostic contains these fields.

{{diagnostic:broken}}

If printing is intentional, add `uses Console` inside `main` before the statement. Otherwise remove the interaction. Recheck the result.

## Read the envelope {#report}

- `version` is the integer schema version. It is independent of the compiler version. Ignore additional optional fields within version 1.
- Exit 0 indicates success. Exit 1 indicates failure. Usage errors exit 2 and write text to standard error.
- Check `ok`, `stages` and individual test results when reading `verify`. A test can fail with an empty `diagnostics` array.

A subscript such as `items[0]` produces `E0100` at `[0]`. For an array or map, `get(...)` returns an `Option`. Decide how to handle `None` before consuming the value. A write uses `set!(...)` on a mutable collection.

## Apply an edit {#offsets}

Spans start at zero and use UTF-8 bytes with an exclusive end. Here bytes 15 through 19 spell `print` with LF line endings. Group edits by their own file, validate the source revision, reject overlaps and apply from the highest byte offset down.

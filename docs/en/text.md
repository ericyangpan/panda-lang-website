# Text and paths

Panda stores strings in UTF-8. Choose bytes, Unicode scalars or grapheme clusters before counting or iterating.

## Measure a string {#length}

For `"熊猫"`, `bytes().length()` gives `6`. Both `scalars().count()` and `graphemes().count()` give `2`. A letter with a combining accent can have two scalars and one grapheme. Equality and substring search compare the exact UTF-8 representation.

## Split a list {#split}

Import `std.text`, then call `try text.split("tea,pear", by: ",")` inside a function declaring `fails text.TextError`. The separator is literal. Use `try text.join(parts, with: ",")` to put a comma between items. See [a running example of concat](/docs/input/).

## String {#string}

These methods are available directly on string values without an import.

{{api:String}}

## std.text {#text}

Use `std.text` for Unicode whitespace, literal matching, splitting, joining and number formatting. Both `parse_int_radix` and `from_int_radix` take a `base:` argument. Parsing accepts an optional sign. Formatting uses lowercase letters.

Choose `parse_decimal` for exact quantities such as prices and `parse_float` for measurements that allow rounding. Both accept ASCII digits, an optional sign and an optional exponent such as `e-2`. A decimal point needs digits on both sides. Surrounding spaces, numeric suffixes, `NaN` and `Infinity` fail with `text.TextError`.

{{api:std.text}}

## std.path {#path}

`path.stem("photos/panda.jpg")` returns `"panda"`. These operations work on path strings. They do not open a file.

Both slashes and backslashes separate path components on every host. Only `normalize` resolves `.` and `..`. It preserves unresolved parents in relative paths and stops at a root, including the share in a UNC path. When no relative components remain, the result is `.` or the original drive prefix.

Normalization cannot resolve symlinks or grant file access. The [file grant](/std/host/#grants) must match the exact path passed to the host.

{{api:std.path}}

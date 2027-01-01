# Collections and options

An index can be missing without making the whole computation fail. `Option[T]` expresses that choice as `Some(value)` or `None`.

## Look up an element {#lookup}

{{demo:lookup}}

Indexing starts at zero. The first lookup prints `Lin`. The second misses and prints `Guest`. A shorter version is `names.get(i).value_or("Guest")`. The fallback expression is evaluated even when a value exists.

## Choose a collection {#choose}

- `Array[T]` keeps a sequence. Use `append!(value)` to keep using the original, `push!(take value)` to transfer it and `pop!()` to remove the last item.
- `Map[String, Int]()` creates an empty map. `get` preserves the difference between a missing key and a stored zero.
- `use std.collections` makes `collections.unique([2, 1, 2])` available. The result keeps first appearances in order, giving `[2, 1]`.

## Array {#array}

Array methods use zero-based indices. A trailing `!` requires a writable receiver. Use `slice` for an independent array or `view` to borrow a range for reading.

Use `append!` for copyable elements. After `packets.push!(take packet)`, the name `packet` can no longer be read. A temporary also needs the marker, as in `packets.push!(take Buffer(3, 7))`.

An `Array[Buffer[Int]]` owns its buffers exclusively. It supports `length()`, `push!`, `pop!`, `truncate!` and `clear!`. Match the result of `pop!()` directly or use `match take saved` if you stored it first. An empty array yields `None`.

{{api:Array}}

## Map {#map}

Use `key_at` or `value_at` for one position. Positions follow the first insertion of each key. Updating a value keeps its position. Removing a key and inserting it again moves it to the end.

{{api:Map}}

## Option and Result {#option}

An option describes absence. A result preserves the reason for failure. Use `ok?` or `err?` to check the outcome alone. Use `match` to read its value or error.

{{api:Option,Result}}

## Buffer and View {#buffer}

A view retains read access to its source through the last use.

{{api:Buffer,View}}

## std.collections {#sets}

Use `unique?` to check for repeated keys and `duplicates` to list them in order of first appearance. For an array sorted by `T.before?`, `lower_bound` and `upper_bound` delimit the range of equal items. Neither search checks that the input is sorted.

Use `min_index` or `max_index` to find a position in one pass, even in an unsorted array. Both follow `T.before?` and count from zero. If you already have two sorted arrays, `merge_sorted` combines them in one pass without checking the order. A tie keeps the original order within each array and puts the left array’s items first.

{{api:std.collections}}

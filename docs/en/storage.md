# Buffers and views

Use an array for independent values. Use a buffer when a piece of storage must have one owner. A view borrows storage for reading.

## Read before writing {#borrow}

{{demo:views}}

The loop prints the original four numbers. After the last read of `window` the borrow ends. `fill!` can now overwrite the buffer and the final lookup returns `9`. Moving the write before the loop conflicts with the later reads.

## Borrow a range {#range}

`data.view()` borrows the whole sequence. `data.view(1..3)` selects indices 1 and 2. Handle `Bounds` when the range is invalid. A single-element `get` reports absence with `None`.

## Transfer ownership {#take}

`take` transfers exclusive ownership. A transferred binding cannot be reused as if it still owned the buffer. For a borrowed exclusive buffer, arrange fallible work before writing. A failure cannot escape after such a write.

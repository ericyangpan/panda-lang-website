# JSON codecs

Import `std.json`. The type argument to `json.decode` selects the expected shape and numeric representation.

## Decode an array {#decode}

`try json.decode[Array[Int]]("[2,3]")` yields the array `[2, 3]`. Include `json.DecodeError` in the caller’s `fails` clause. A bad element keeps its path, so a failure at `$[1]` points to the second item.

If you only need to check a document, use `json.validate`. It rejects duplicate keys and invalid Unicode escapes. A number such as `1e400` can pass validation even though it exceeds the range of a finite `Float`. When you need a typed result, call `json.decode` directly. It already checks the document.

In an `Err(problem)` arm, `problem.path()` identifies the failing part of the value. Use `std.json.DecodeError.path` and `std.json.EncodeError.path` as separate [catalog queries](/docs/agents/#lookup).

## Derive a record codec {#derive}

Save this program as `src/main.panda` in a fresh package. Decoding fills in the missing port. The program prints `8080` and then the encoded settings.

{{guide:settings}}

Each direction requires an explicit implementation. Derivation requires public fields. Decoding also requires a public initializer. The decoder fills in a missing `port` with `8080`, rejects a supplied `null` for this integer and rejects duplicate or unknown keys.

An optional field without a default becomes `None` when absent. Explicit `null` also maps to `None` for that field. Encoding `None` emits the key with a null value.

A derived record respects the handwritten JSON implementation of a nominal integer or string field, including a present optional field. Encoding and decoding are independent. If the encoder masks a secret, the record contains the masked value. If either implementation fails, the record reports the field path. The default scalar mapping applies only in a direction without a custom implementation.

## std.json {#json}

Select encoding and decoding separately for each record type.

{{api:std.json}}

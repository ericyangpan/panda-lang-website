# JSON codecs

Import `std.json`. The type argument to `json.decode` selects the expected shape and numeric representation.

## Decode an array {#decode}

`try json.decode[Array[Int]]("[2,3]")` yields the array `[2, 3]`. Include `json.DecodeError` in the caller’s `fails` clause. A bad element keeps its path, so a failure at `$[1]` points to the second item.

## Derive a record codec {#derive}

Place these declarations in a package module such as `src/main.panda`, before the entry function.

```panda
use std.json

pub type Settings
  pub init
  pub host: String
  pub port: Int = 8080

extend Settings as json.Encodable
  derive

extend type Settings as json.Decodable
  derive
```

Each direction requires an explicit implementation. Derivation requires public fields. Decoding also requires a public initializer. The decoder fills in a missing `port` with `8080`, rejects a supplied `null` for this integer and rejects duplicate or unknown keys.

An optional field without a default becomes `None` when absent. Explicit `null` also maps to `None` for that field. Encoding `None` emits the key with a null value.

## std.json {#json}

Select encoding and decoding separately for each record type.

{{api:std.json}}

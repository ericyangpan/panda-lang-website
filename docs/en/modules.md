# Modules and visibility

The root module of a package is `src/`. Every subdirectory is a separate module. The directory determines which files share private declarations.

## Resolve a name {#names}

```text
garden/
  Panda.toml
  Panda.lock
  src/
    main.panda
    math/
      square.panda
```

`use math.square` in `main.panda` imports the function into that file. Another file in the same directory must declare its own imports. Standard modules use the reserved `std` namespace. Standalone files may import standard modules.

## Choose visibility {#visibility}

| Declaration | Accessible from |
| --- | --- |
| `fn square` | Defining module |
| `pkg fn square` | Same package |
| `pub fn square` | Importing packages |

A submodule has no automatic access to its parent’s private names. Moving a declaration into another directory changes its qualified identity. Define an extension in the module that owns the type.

Top-level `pub` and `pkg` require a package. Omit both in a single-file script. An executable entry is always a private `fn main()`, even in a package.

## Construct a record {#construct}

A public type, its fields and its initializer have separate visibility. `pub init` exposes construction. Supply field labels in declaration order. Omit a field only when a default permits it. See [JSON codecs](/std/json/#derive) for an example.

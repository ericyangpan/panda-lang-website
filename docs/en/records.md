# Records and interfaces

A record stores related fields. An interface describes behavior a caller can request from different types.

## Give a book a label {#label}

{{demo:labels}}

`Book(title: "Panda")` constructs a value. `@title` reads the field of the current instance. The function `show` can print the label of any type that explicitly implements `Label`.

## Select behavior {#extend}

`type` introduces the data. `extend Book` adds ordinary instance methods. `extend type Book` adds type-level operations such as factories. `extend Book as Label` declares conformance. Having a method of the right shape alone does not establish it.

A field and an ordinary instance method on the same record must have distinct names. Declaring both `meter.count` and `meter.count()` produces `E0202`. Renaming the method keeps the field label and its JSON key. The type method `Meter.count()` and the explicit view `(meter as Counter).count()` have different receivers and can coexist with the field.

## Preserve a type {#bound}

`T: Label` is a generic bound. Code in the function can rely on the bound and keeps the concrete type of `T`. To store different implementations together, convert each value with `as Label` and use `Array[Label]`.

With `alias Face = Label`, the view `book as Face`, the bound `T: Face` and the implementation `extend Book as Face` all select `Label`. An implementation under either name counts as the same implementation. An alias cannot own methods or turn a type-level interface into a runtime value.

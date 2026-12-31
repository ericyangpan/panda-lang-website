# Your first program

Run a complete Panda program in your browser. Each example uses Panda 0.22.0 and runs locally as WebAssembly.

## Say hello {#hello}

Select **Run**. The program writes one line to the console.

{{demo:first}}

You should see `Hello, Panda!`. You can copy the source as `first.pnd`. The browser runs the bundled programs, so you can follow this guide while the compiler is still in private development.

## Read the three lines {#read}

- `fn main()` names the entry point. The empty parentheses mean it takes no arguments.
- `uses Console` declares that this function needs access to the console. Removing it makes the compiler reject the print call.
- `do print(...)` performs the interaction. Double quotes delimit a `String`. The indentation puts this statement inside `main`.

## Where to go next {#next}

[Read a name from input](/docs/input/) to change the greeting. To see how Panda handles a number too large to store, run [the square example](/docs/errors/#square).

Looking up a function? Search for `Array.get` or browse the [standard library](/docs/collections/). Tools can read the [Markdown index](/llms.txt).

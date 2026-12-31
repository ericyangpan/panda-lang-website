# Your first program

Try Panda {{version}} in your browser without installing anything. Each example runs on your device as WebAssembly.

## Say hello {#hello}

Select **Run**. The program writes one line to the console.

{{demo:first}}

You should see `Hello, Panda!`.

## Read the three lines {#read}

- `fn main()` names the entry point. The empty parentheses mean it takes no arguments.
- `uses Console` declares that this function needs access to the console. Removing it makes the compiler reject the print call.
- `do print(...)` performs the interaction. Double quotes delimit a `String`. The indentation puts this statement inside `main`.

## Run it locally {#local}

[Check your compiler](/docs/projects/#install) with `panda --version`. If it matches Panda {{version}}, save the code as `first.panda` in an empty directory and run `panda run first.panda` there. Look for the same greeting.

For a program with two source files, [create a project](/docs/projects/#init) and run its tests.

## Where to go next {#next}

[Read a name from input](/docs/input/) to change the greeting. To see how Panda handles a number too large to store, run [the square example](/docs/errors/#square).

Looking up a function? Search for `Array.get` or browse the [standard library](/std/). For tools, see [how to select the matching Markdown and API files](/docs/agents/#version).

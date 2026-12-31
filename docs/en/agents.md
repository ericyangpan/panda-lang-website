# Working with agents

Before editing a call, look up its exact labels and requirements. The development CLI can answer both questions with versioned JSON.

## Look up a contract {#lookup}

```sh
panda capabilities Array.get --json
panda capabilities std.text.split --json
```

`Array.get` is a query key. The receiver is `Array[T]` and the call is `items.get(index)`. The return type `Option[T]` requires handling absence. Read `additionalForms` for specialized receivers and alternate argument lists.

Without a local compiler, read the [capabilities catalog](/capabilities.json). It lists standard imports and selected built-ins. Project declarations and runtime permissions require separate checks.

## Trace an edit {#inspect}

Run these commands inside [garden](/docs/projects/#init). Use `--refs` for references and `--impact` to follow affected callers and tests.

```sh
panda inspect square --refs --json
panda inspect square --impact --json
panda check --json
panda verify --json
```

For `inspect` and `diff`, `ok: true` together with `checked: false` signals partial analysis. Require a full check before treating a change as verified. Avoid expanding a public `uses` or `fails` clause without reviewing its callers.

## Read the site as text {#markdown}

Start with [llms.txt](/llms.txt) for the bilingual index. Each page has a Markdown link. [llms-full.txt](/llms-full.txt) contains both editions, including program sources and API signatures.

Look up the same symbol in the [standard library examples](/std/examples.json) and the [API catalog](/capabilities.json). Check the compiler versions match. Each example includes a complete source file, command and expected output. HTTP examples include a second terminal request and the expected response body.

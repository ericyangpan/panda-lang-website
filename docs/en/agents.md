# Working with agents

Use the workspace compiler to decide which calls a project can make. This guide covers Panda {{version}}.

## Match the workspace {#version}

1. Run `panda --version` and `panda capabilities --json` with the same executable the project uses. Check `ok`, `compiler` and, when present, `language.sourceExtension`. The integer `version` identifies the JSON schema.
2. Read `/versions.json` at the site root once. Match `versions[].version` to the compiler and keep the entry’s `path` for every request. For this edition the path is `/v/{{version}}/`. The development preview at `/next/` can change. If `default` is `null`, no default release is listed.
3. Compare the contracts you need, including `fails`, `uses`, `forbids` and constraints. Two preview builds can share a version number. If the catalogs differ, follow the local compiler.

If a local query is unavailable, report which capabilities remain unverified. Never substitute the latest online catalog. If the site lacks a matching edition, keep using local queries and [diagnostics](/docs/diagnostics/).

## Look up a contract {#lookup}

If you only know a call’s short name, run `panda capabilities --find join`. Compare the argument types and labels of [path.join](/std/text/#api-std.path.join) and [text.join](/std/text/#api-std.text.join) before choosing an import.

{{commands:lookup}}

`Array.get` is a query key. The receiver is `Array[T]` and the call is `items.get(index)`. The return type `Option[T]` requires handling absence. Read `additionalForms` for specialized receivers and alternate argument lists.

For `problem.path()`, the receiver determines the query key. Look up [the decoding method](/std/json/#api-std.json.DecodeError.path) on `std.json.DecodeError` and [the encoding method](/std/json/#api-std.json.EncodeError.path) on `std.json.EncodeError`.

The catalog covers standard imports and selected built-ins. Check project declarations and runtime permissions separately.

## Trace an edit {#inspect}

Run these commands inside [garden](/docs/projects/#init). Use `--refs` for references and `--impact` to follow affected callers and tests.

{{commands:inspect}}

For `inspect` and `diff`, `ok: true` together with `checked: false` signals partial analysis. Require a full check before treating a change as verified. Avoid expanding a public `uses` or `fails` clause without reviewing its callers.

To protect a rule named `eligible?`, run `panda review BASELINE --project DIR --protect 'eligible?'`. Keep the trusted `BASELINE` separate from the candidate directory `DIR`. Both projects must have the same root package name and a lockfile matching their own dependencies. The command replays the baseline tests and flags changes to the rule or its dependencies even when all tests pass.

## Read the site as text {#markdown}

Start with [llms.txt](/llms.txt) for a short English guide to writing and verifying Panda code. Follow its Markdown links to individual topics or load [llms-full.txt](/llms-full.txt) for the complete English reference, including API signatures and Cookbook programs.

Look up a symbol in the [API catalog](/capabilities.json) at `/v/{{version}}/capabilities.json` and the [example index](/std/examples.json) at `/v/{{version}}/std/examples.json`. Check both `compiler` fields against the workspace. Each example includes the source, command and expected output. HTTP examples also include a second terminal request and the expected response body.

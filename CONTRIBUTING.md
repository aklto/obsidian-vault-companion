# Contributing

Thanks for taking an interest. This is a small plugin with a narrow purpose — making a
vault of machine-written notes readable — so the most useful contributions are bug
reports with a reproduction, and fixes that keep the compatibility promises in the
README intact.

## Getting set up

```bash
npm install
```

Node 22 or newer, and nothing else. The tests run against stubs rather than against
Obsidian, so you do not need a vault, or even Obsidian, to work on the logic.

To try a change in a real vault, run `npm run dev` and symlink the repository into
`<vault>/.obsidian/plugins/vault-companion`, then reload the plugin from Obsidian's
settings.

## The gate

Everything below must pass before a pull request is ready. CI runs the same commands,
on Node 22 and Node 24.

```bash
npx tsc --noEmit
npm test
npm run build
```

TypeScript runs with `strict`, `noUnusedLocals`, `noUnusedParameters` and
`noImplicitOverride`. The plugin compiles against the typings of its own
`minAppVersion`, which is what makes the compiler reject an API newer than the
Obsidian releases the plugin claims to support. Do not raise that pin to make a build
pass; raising it is a decision about compatibility, and it belongs in its own change
together with the README.

## Reaching into Obsidian's internals

Obsidian's public API offers no way to change what the file explorer, a tab header or
the graph prints for a file, so the three display features reach into undocumented
properties. Three rules keep that contained, and a change that breaks one of them will
be sent back:

- every such access lives in [`src/obsidian/internals.ts`](src/obsidian/internals.ts),
  and nothing outside that file touches an undocumented property;
- nothing in it throws: when a shape it expects is missing it returns `null`, `false`
  or an empty result, so a future Obsidian version degrades the plugin to "no
  substitution" instead of breaking the vault;
- every patch is reversible, so unloading the plugin leaves no trace.

If you add an access, say in a comment which Obsidian versions you read the shape out
of, as the existing ones do.

## What a good test looks like here

A test that passes against a broken implementation is worse than no test, because it
makes the next person confident for no reason. Before you submit one, break the code
it covers — delete the branch, invert the condition, drop the guard — and confirm the
test fails. If it still passes, the test is asserting something other than what you
think.

The logic in `src/core/` is pure and takes plain data, so most behaviour can be tested
without any test double at all. For the adapters, [`tests/stubs/fake-app.ts`](tests/stubs/fake-app.ts)
stands in for the parts of Obsidian the plugin uses; extend it rather than mocking
Obsidian from scratch in a single test.

## Conventions

- Comments and documentation are English. Comments explain *why*, not what — the code
  already says what.
- The interface strings are Russian on purpose: the vault this was written for is kept
  in Russian. They all live in [`src/strings.ts`](src/strings.ts). Add new ones there
  rather than inline, and do not translate them unless the product's language is
  changing on purpose.
- `src/core/` must not import from `obsidian`. That split is what keeps the thinking
  testable, and it is easy to lose one import at a time.
- Two-space indent, double quotes, semicolons. There is no automatic formatter, so
  match the file you are editing instead of reformatting it.
- Commit messages are conventional commits (`feat:`, `fix:`, `docs:`, `test:`),
  written in the imperative, with a body that explains the reason when the reason is
  not obvious from the diff.

## Never commit

- `main.js` — the bundle is built, not stored; it is in `.gitignore` for that reason
- Vault contents: note text, titles, file names or screenshots from a real vault
- Personal data: home directory paths, host names, sync credentials

The repository is public and its history is public with it; something removed in a
later commit is still published. If you believe sensitive data has landed, say so
privately first — see [SECURITY.md](SECURITY.md).

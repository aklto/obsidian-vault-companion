# Vault Companion

[![CI](https://github.com/aklto/obsidian-vault-companion/actions/workflows/ci.yml/badge.svg)](https://github.com/aklto/obsidian-vault-companion/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

An Obsidian plugin for vaults whose notes are written by a machine.

When notes are created automatically, their file names have to be predictable:
ASCII only, derived from nothing but a timestamp and a slug, so that re-running
the writer produces the same file instead of a duplicate. That makes the file
name machinery — stable and safe to sync, but not something anyone wants to
read. The readable title lives in the `title` frontmatter property instead:

```markdown
---
title: Люблю сосиски
created: 2026-12-01T18:56:28.283246+04:00
---
```

Obsidian shows the file name. This plugin shows the title.

## What it does

**1. Frontmatter titles.** The `title` property is displayed instead of the file
name in the file explorer, on tab headers, and in the graph and local graph.
Notes without the property — hand-written ones, with no frontmatter at all —
keep showing their file name, so nothing is ever hidden.

Renaming from the explorer still edits the real file name: the inline rename box
is restored to the file name before it opens, so accepting it cannot turn a file
name into its display title.

**2. A dashboard view** in the sidebar, listing:

- the ten most recently created notes, by their `created` property;
- every note under `Concepts/`;
- notes with neither inbound nor outbound links.

All three come from Obsidian's metadata cache, so they agree with the rest of
the app and no file is read twice.

**3. A vault setup command** that creates `Inbox/` and `Concepts/` if they are
missing and applies three graph colour groups:

| Query                              | Colour            |
| ---------------------------------- | ----------------- |
| `path:Concepts`                    | amber (`#e8b85c`) |
| `[tg_message_id]`                  | blue (`#6fa8dc`)  |
| `-[tg_message_id] -path:Concepts`  | green (`#86c06a`) |

The command is idempotent: colour groups you added yourself keep their place
and their colour, and a second run reports that there was nothing to do.

Writing the file is not sufficient on its own, and this is worth knowing before
hand-editing `graph.json` ever again: the graph keeps its settings in three
places — the file, the graph plugin's in-memory copy, and a per-view copy in
every open graph. A view writes its own copy back over the plugin's whenever
anything in it changes, and the plugin's copy is what reaches the file. Edit the
file alone while a graph is open and the edit is undone. The command updates all
three, the open views first.

## Commands

| Command                   | What it does                                   |
| ------------------------- | ---------------------------------------------- |
| Открыть дашборд           | Opens the dashboard in the right sidebar       |
| Настроить хранилище       | Creates the folders, applies the colour groups |
| Обновить заголовки        | Re-applies titles to every surface             |

The interface is in Russian, matching the vault this was written for. All the
wording lives in [`src/strings.ts`](src/strings.ts).

## Installing

There is no release build in this repository. Build it and copy three files
into the vault:

```bash
npm install
npm run build
```

Then copy `main.js`, `manifest.json` and `styles.css` into
`<vault>/.obsidian/plugins/vault-companion/` and enable **Vault Companion** in
*Settings → Community plugins*. Obsidian rewrites its own configuration files
when it exits, so close it before copying anything into `.obsidian/`.

## Compatibility

`minAppVersion` is `1.11.0`, and the plugin compiles against the 1.11 typings
so that the compiler rejects any API newer than that. The internals it relies
on — the explorer row's `updateTitle`, the tab header's text element, the
method a graph node uses to label itself, and the three places the graph keeps
its settings — were read out of both the 1.11 and the 1.15 application bundles,
and are the same in each.

Obsidian's public API offers no way to change what the explorer, a tab header or
the graph prints for a file, so those three features reach into internals. Every
such access is confined to
[`src/obsidian/internals.ts`](src/obsidian/internals.ts) and guarded: if a shape
it expects is missing, the function returns nothing instead of throwing, and the
affected surface simply keeps showing file names. The rest of the plugin — the
dashboard and the setup command — uses the documented API only.

Every patch is reversible, so disabling the plugin restores all three surfaces.

## Development

```bash
npm install
npm test        # unit tests
npm run dev     # rebuild main.js on change
npm run build   # typecheck, then build main.js
```

The code is split so that the thinking is testable without Obsidian:

- `src/core/` — pure logic, no Obsidian imports: title resolution, timestamp
  parsing, recency ordering, isolated-note detection, graph colour merging, and
  the dashboard assembly. This is what the unit tests cover.
- `src/obsidian/` — thin adapters: read the metadata cache, patch the three
  display surfaces, write the configuration.

The test suite is written to fail when the implementation is wrong rather than
to describe it: every rule it states has been checked by breaking the code and
watching the corresponding test go red.

## Contributing

Bug reports with a reproduction are the most useful thing. The gate a change has
to pass, and the rules around the undocumented APIs, are in
[CONTRIBUTING.md](CONTRIBUTING.md); what the plugin touches in a vault, and what to
do if you find something worse than a bug, are in [SECURITY.md](SECURITY.md).

## Licence

MIT. See [LICENSE](LICENSE).

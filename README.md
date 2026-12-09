# Vault Companion

[![CI](https://github.com/aklto/obsidian-vault-companion/actions/workflows/ci.yml/badge.svg)](https://github.com/aklto/obsidian-vault-companion/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/aklto/obsidian-vault-companion?sort=semver)](https://github.com/aklto/obsidian-vault-companion/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/aklto/obsidian-vault-companion/total)](https://github.com/aklto/obsidian-vault-companion/releases)

**English** · [Русский](README.ru.md)

An Obsidian plugin that shows each note's readable title instead of its file
name, and adds a small dashboard of what is in your vault.

Notes that a program writes for you get plain, predictable file names (a date
and a short code), which are safe to sync but hard to read. The readable title
sits in the note's `title` property instead:

```markdown
---
title: Люблю сосиски
created: 2026-12-01T18:56:28.283246+04:00
---
```

Obsidian shows the file name. This plugin shows the title.

It was made as the companion to
[tg-obsidian](https://github.com/aklto/tg-obsidian-notes), a Telegram bot that
turns voice messages into notes, and it is useful on its own for any vault
whose notes carry a `title` property.

## Install

**[⬇ Download vault-companion.zip](https://github.com/aklto/obsidian-vault-companion/releases/latest/download/vault-companion.zip)**

That link always gives you the newest version.

### Step by step

This route is for the desktop app. On a phone or tablet, use BRAT (below).

The buttons quoted here are named as in Obsidian in English. If your Obsidian is
in another language, the buttons are in the same places.

1. Click the download link above. Your browser saves `vault-companion.zip`,
   usually into the Downloads folder. (Safari on a Mac unzips it for you, so you
   may find a `vault-companion` folder there instead; use that folder.)
2. Open Obsidian, open your vault, and open the settings (the gear icon at the
   bottom left, or **Settings** in the menu). In the left column click
   **Community plugins**.
3. If you see a row **Allow community plugins** with a button **Exit
   Restricted mode**, click the button. If you do not see it, restricted mode is
   already off: go to step 4. Restricted mode is Obsidian's safety switch: while
   it is on, no plugin can run. Turn it off only for plugins you trust. You
   should now see **Installed plugins** with a folder icon and a reload icon
   next to it.
4. Click the folder icon (its tooltip says **Open plugins folder**). A window
   with your vault's plugins folder opens. It may be empty.
5. Unpack the zip into that folder. On a Mac, double-click the zip (or skip this
   if Safari already gave you the folder), then drag the `vault-companion`
   folder into the plugins folder. On Windows,
   right-click the zip, choose **Extract All**, point it at the plugins folder
   and confirm. You should see a folder called `vault-companion` inside the
   plugins folder, with `main.js`, `manifest.json` and `styles.css` inside it.
   If instead you see a second `vault-companion` folder inside the first one,
   move the inner one up a level.
6. Go back to Obsidian and click the reload icon (its tooltip says
   **Reload plugins**). **Vault Companion** now appears under **Installed
   plugins**.
7. Switch on the toggle next to **Vault Companion**.

You should now see a dashboard icon in the left ribbon (the vertical strip at
the left edge of the window). If it is not there, close Obsidian completely and
open it again.

### With BRAT (updates itself)

[BRAT](https://github.com/TfTHacker/obsidian42-brat) is a plugin that installs
other plugins straight from GitHub and keeps them up to date.

1. In **Settings → Community plugins** (turn off restricted mode first, step 3
   above) click **Browse**, type `BRAT` in the
   search box, open **BRAT** in the results, click **Install**, then **Enable**.
2. Open the command palette (Ctrl+P, or Cmd+P on a Mac), type `add a beta
   plugin` and choose **BRAT: Plugins: Add a beta plugin for testing (with or
   without version)**. A window titled **GitHub repository for beta plugin:**
   opens.
3. Paste `aklto/obsidian-vault-companion` into the box and click **Add
   plugin**. After a few seconds a notice says the plugin was installed.
4. Open **Settings → Community plugins** and switch on **Vault Companion**.
   The dashboard icon appears in the left ribbon.

### From Obsidian's catalogue

Vault Companion is not listed in Obsidian's community plugin catalogue yet. The
two ways above give you the same plugin.

### Updating and removing

To update, download the new zip and unpack it. Then copy the three files in the
new `vault-companion` folder (`main.js`, `manifest.json` and `styles.css`) into
the existing `vault-companion` folder in the plugins folder, and agree to
replace them. Do not drag the whole folder over the old one: on a Mac that
replaces the folder itself and deletes your saved Language setting. Then in **Settings →
Community plugins**, switch **Vault Companion** off and on again in the **Installed
plugins** list, or restart Obsidian. **Reload plugins** is not enough: it
only refreshes the list and leaves a plugin that is already on running its old
code. You should see the dashboard icon disappear from the left ribbon when you
switch the plugin off and come back when you switch it on. With BRAT, the plugin
updates by itself when BRAT checks for updates.

To remove it, switch the plugin off in **Settings → Community plugins** and delete
the `vault-companion` folder from the plugins folder. Nothing else in your
vault changes, except the `Inbox` and `Concepts` folders and the graph colours
if you ran **Set up vault**; those stay until you remove them yourself.

## First steps

1. Open the command palette: Ctrl+P, or Cmd+P on a Mac. Type `Set up vault` and
   press Enter. A notice appears saying the folders and the graph colour groups
   are in place (or already were).
2. Open the palette again, type `Open dashboard` and press Enter. A panel opens
   in the right sidebar listing your recent notes, the notes under
   `Concepts/`, and the notes that have no links.

Notes that have a `title` property now show it in the file explorer and on tab
headers.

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

| Command (English)  | Command (Russian)       | What it does                                   |
| ------------------ | ----------------------- | ---------------------------------------------- |
| Open dashboard     | Открыть дашборд         | Opens the dashboard in the right sidebar       |
| Set up vault       | Настроить хранилище     | Creates the folders, applies the colour groups |
| Refresh titles     | Обновить заголовки      | Re-applies titles to every surface             |

The interface follows Obsidian's language: Russian if Obsidian is in Russian,
English otherwise. You can change it in the plugin's settings. All the wording
lives in [`src/strings.ts`](src/strings.ts).

## Settings

The plugin has one setting, **Language**. To find it, open the settings and click
**Vault Companion** in the left column (it is listed with the other plugins,
below the core ones). The options are **Same as Obsidian** (the default),
**English** and **Русский**. The change applies after you restart Obsidian, or
switch Vault Companion off and on again in **Settings → Community plugins**,
because Obsidian cannot rename a command once it has been registered.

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

### Releasing

1. Add a section for the new version to `CHANGELOG.md` and commit it.
2. Run `npm version X.Y.Z`. It bumps `package.json`, `manifest.json` and
   `versions.json`, commits, and tags the commit `X.Y.Z` (no `v`). It refuses to
   run if the working directory is not clean or if `CHANGELOG.md` has no section
   for the new version.
3. Run `git push --follow-tags`.

The Release workflow does the rest: it builds the plugin and publishes the
release with `main.js`, `manifest.json`, `styles.css` and `vault-companion.zip`.

## Contributing

Bug reports with a reproduction are the most useful thing. The gate a change has
to pass, and the rules around the undocumented APIs, are in
[CONTRIBUTING.md](CONTRIBUTING.md); what the plugin touches in a vault, and what to
do if you find something worse than a bug, are in [SECURITY.md](SECURITY.md).

## Licence

MIT. See [LICENSE](LICENSE).

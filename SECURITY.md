# Security policy

## Reporting a vulnerability

Please report security issues privately, through GitHub's **Security → Report a
vulnerability** on this repository, rather than in a public issue. That includes
anything that would expose the contents of someone's vault or let a note change what
the plugin does.

You should get a first response within a week. There is no bounty; this is a personal
project.

## What this plugin touches

Installing it gives it what every Obsidian plugin gets: the ability to read and write
anything in the vault it runs in, through Node. What it actually uses:

- **Note metadata**, read from Obsidian's own cache — frontmatter, link targets, file
  names — to decide what the explorer, the tabs, the graph and the dashboard show. No
  note body is ever read.
- **Two folders**, `Inbox` and `Concepts`, created when you run the setup command.
- **One configuration file**, `graph.json` in the vault's config directory, where the
  graph's colour groups are written.
- **One settings file**, `.obsidian/plugins/vault-companion/data.json`, written when
  the Language setting is changed. It holds only that setting.
- **Three display surfaces**, patched through undocumented Obsidian properties so they
  print a note's `title` instead of its file name.

Consequences worth knowing before you install it:

- **No network.** The plugin makes no requests of any kind, so nothing in your vault
  leaves the machine through it. Its only runtime dependency is Obsidian itself: the
  bundle that ships contains no third-party code.
- **`graph.json` is rewritten, not merged, if it is corrupt.** The colour groups are
  the only thing in that file this plugin claims to own, and Obsidian rewrites the rest
  from memory anyway — but if you keep hand-edited settings there, copy the file before
  the first run of the setup command. Everything else the command does is additive: a
  second run reports that there was nothing to do.
- **The internals can break on an Obsidian update.** Every such access is guarded and
  returns nothing rather than throwing, so a release that changes those shapes costs
  you the name substitution and nothing else. Nothing in the vault is rewritten on that
  path.
- **A plugin is code you run.** If the supply chain matters to you, build the bundle
  yourself — `npm ci && npm run build` produces `main.js` from the sources in this
  repository — rather than trusting one somebody else compiled.

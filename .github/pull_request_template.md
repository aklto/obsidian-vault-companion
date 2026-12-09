## What this changes

<!-- The behaviour that is different afterwards, in a sentence or two. -->

## Why

<!-- The problem this solves. If it fixes a failure, describe the failure. -->

## Checks

- [ ] `npx tsc --noEmit` passes
- [ ] `npm test` passes
- [ ] `npm run build` passes
- [ ] New tests fail when the code they cover is broken (I checked)
- [ ] Any new access to Obsidian internals is in `src/obsidian/internals.ts`, cannot
      throw, and is reversible
- [ ] No vault contents, personal paths or built `main.js` in the diff

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A "점심 메뉴 룰렛" (lunch-menu roulette) web app: a canvas spinning wheel that picks a lunch
menu. The entire app is a **single, dependency-free `index.html`** (inline HTML/CSS/JS, no
build step, no external CDN). This is a deliberate invariant — see Constraints below.

## Commands

```bash
npm run lint     # static checks: parse inline JS, validate JSON, check icon.svg
npm run build    # assemble dist/ (copies + validates referenced files); dist/ is gitignored
npm test         # smoke suite (scripts/test.mjs) — asserts key structure/features exist
npm run check    # lint && build && test  (what the pre-commit hook runs)
```

- No dev server: open `index.html` directly in a browser (`Start-Process index.html` on Windows).
- The check scripts are plain Node ESM (`scripts/*.mjs`), **no dependencies** — `npm install` is not needed.
- **Running a single test:** `scripts/test.mjs` is a tiny custom runner (`it()` helper); there is
  no name filter. Run one *category* by calling its script directly (`node scripts/test.mjs`), or
  temporarily narrow the `it(...)` calls. The suite is structural (regex/JSON assertions), not runtime.
- Deploy: Netlify Drop — drag the project folder onto https://app.netlify.com/drop.

## Architecture

**`index.html`** — everything lives here. Notable coupling that spans the file:

- **Wheel/winner math is inverted and must stay in sync.** `spin()` picks the winner *first*,
  then computes a target rotation so that segment's center lands under the top pointer (fixed at
  `-π/2`). `indexAtPointer()` reverses the same math to report which segment is under the pointer;
  it's used both for the winner sanity and the decelerating "tick" sound. If you touch the pointer
  angle, segment layout, or `base`/`to` rotation formula, update *both* places together.
- **State** persists in `localStorage`: `lunch_items` (menu list) and `lunch_muted`. `load()`
  sanitizes `lunch_items` (strings only, trimmed, ≤12 chars) because that value is untrusted.
- **Delight features** (confetti overlay canvas, Web Audio synth for tick/fanfare, `navigator.vibrate`,
  result pop) are hooked at the completion branch of the `spin()` rAF loop. Respect
  `reduceMotion` (`prefers-reduced-motion`) — it shortens the spin and skips confetti.

**`scripts/{lint,build,test}.mjs`** — dependency-free dev tooling. `lint` extracts the single
`<script>` block from `index.html` and parses it with `new Function(...)` (syntax-only), so keep
the JS in **one** `<script>` block. `build` emits `dist/`.

**`.claude/` — this repo ships its own Claude Code tooling:**
- `skills/diff-review/` — a code-review skill (named `diff-review` to avoid shadowing the built-in `/code-review`).
- `agents/code-reviewer.md` — a subagent that invokes the `diff-review` skill; dispatch it for reviews.
- `hooks/precommit.mjs` + `settings.json` — a **pre-commit gate**. See below.

## The pre-commit hook (important, non-obvious)

`settings.json` wires a `PreToolUse` hook (matcher `Bash`, `if: Bash(git commit*)`) that runs
`precommit.mjs`. This is a **Claude Code hook, not a git hook** — it only fires when Claude runs
`git commit` through the Bash tool. On a commit it runs lint→build→test and **blocks with exit 2**
if any fails; `--no-verify` in the command bypasses it.

- The script self-locates the project root via `import.meta.url` (independent of cwd) and reads the
  hook payload from **stdin**, stripping a possible leading BOM before `JSON.parse`.
- After editing `settings.json`, the hook is **not live until `/hooks` is reopened or Claude Code
  restarts** (the settings watcher only tracks dirs that had a settings file at session start).

## Constraints

- **Keep `index.html` single-file and dependency-free** — no npm runtime deps, no external
  `<script src>`/CDN. Offline load and instant start are product requirements; the tooling assumes it.
- **Never render user-controlled menu names via `innerHTML`.** Use `textContent`/`createElement`
  (there was an XSS fix for exactly this). `load()` sanitization is defense-in-depth, not a substitute.

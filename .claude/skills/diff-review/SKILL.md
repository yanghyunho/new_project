---
name: diff-review
description: Review the current code changes (working diff, or specific files if given) for correctness bugs, edge cases, security issues, and simplification/reuse opportunities. Use before committing, when the user asks to review local changes, or when a code-review subagent is dispatched.
---

# diff-review

Perform a focused, high-signal code review of the **changes** in this project — not the
whole codebase. Report only real, actionable findings.

## 1. Gather what changed

Determine the review target in this order:

1. If the user named specific files, review those.
2. Else, if this is a git repo, review the diff:
   - `git diff --staged` if there are staged changes, otherwise `git diff`
   - Fall back to `git diff HEAD~1` if the working tree is clean but a recent commit exists.
3. Else (no git), review the most recently modified source files under the project root
   (e.g. `index.html`, `scripts/*.mjs`), reading them in full for context.

Always read enough surrounding context to understand a change — never review a hunk blind.

## 2. What to look for

Review across these dimensions, in priority order:

- **Correctness** — logic errors, off-by-one, wrong conditionals, incorrect async/ordering,
  state that can desync, unhandled `null`/`undefined`, broken math (e.g. angle/rotation
  calculations in the wheel).
- **Edge cases** — empty inputs, 0/1/many items, duplicate entries, very long strings,
  rapid repeated actions, missing browser APIs (`navigator.vibrate`, `AudioContext`).
- **Security** — untrusted input flowing into `innerHTML`/`eval`/`new Function`, injection,
  leaked secrets, unsafe URL/DOM construction.
- **Reuse & simplification** — duplicated logic that an existing helper already covers,
  dead code, needless complexity, values that should be constants.
- **Consistency** — does the change match the surrounding code's naming, structure, and
  idioms? (This project favors a single dependency-free `index.html`.)

Skip nitpicks that don't change behavior or clarity (pure formatting, subjective style).

## 3. Verify before reporting

For each candidate finding, confirm it is real:
- Re-read the exact lines and trace the code path.
- Ask "would this actually misbehave at runtime?" If you can't construct a concrete case,
  downgrade it to a suggestion or drop it.
- Prefer false negatives over false positives — a noisy review gets ignored.

## 4. Output format

Report findings grouped by severity. For each finding give `file:line`, a one-line problem
statement, and a concrete fix. End with a one-line verdict.

```
## Code Review

### 🔴 Must fix
- `index.html:214` — <problem>. Fix: <concrete change>.

### 🟡 Should fix
- `scripts/build.mjs:30` — <problem>. Fix: <concrete change>.

### 🟢 Nice to have
- <optional cleanups>

**Verdict:** <ship / fix-first> — <one sentence>.
```

If nothing is wrong, say so plainly and state what you checked. Do not invent findings to
fill the sections.

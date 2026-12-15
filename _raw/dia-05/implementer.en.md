## What I received
A clear spec for undo of the last grade and a "dirty deck" indicator, with exact snapshot semantics. Day 4 left 58 passing tests and a clean immutable session, which made undo cheap.

## What I did
Added `hide()` to `session.ts`; an in-memory history in `app.ts` (session, states, newSeen snapshots) pushed before every grade and cleared on start and on leaving the review; an Undo button plus the `U` key (which also works on the complete screen). Added `loadedText` tracking so editing the textarea appends "Unsaved changes: press Load to use them." and disables Start. Seven new tests (65 total), README updated. Tests and build pass.

## Where I deviated and why
No real deviations. One caveat: undoing the very first grade on a fresh profile leaves `{}`/`newSeen: 0` rather than absent keys, so my byte-equality test grades once first.

## My score for the spec I received (1–5) and why
4. Precise and implementable, with the right scope. It slightly overpromised byte-for-byte storage equality in the fresh-profile case.

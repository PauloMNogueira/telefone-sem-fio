## What I received
A clear spec: make orphaned schedules (states whose card id no longer exists in the deck) visible and removable, and fix a focus bug when the last card is deleted from the Cards list.

## What I did
Added the pure `src/orphans.ts` (`orphanedIds`, `withoutOrphans`), an `#orphans` block in `index.html`, and `renderOrphans()`/`forgetOrphans()` in `app.ts`. Removal requires a confirm, is disabled while the deck is dirty, and moves focus to the textarea. Added 11 tests (178 total). README updated. `npm test` and `npm run build` both pass.

## Where I deviated and why
The spec said to fix focus in `focusListRow` only, but deleting the last card uses a second fallback in `deleteListCard()`. I fixed both with the same rule. Otherwise none.

## My score for the spec I received (1–5) and why
4. Precise, with exact strings and tests listed. It missed the second focus fallback site, which a quick grep for `cardFilter).focus` would have shown.

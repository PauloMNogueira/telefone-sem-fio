## What I received
A tight spec for an opt-in Shuffle setting: a pure Fisher–Yates function, a `fc.shuffle` storage key, a checkbox, one line in `startReview()`, README edits and 13 listed tests. It even pointed out the trap that `saveNewPerDay` overwrites `fc.settings`, so the new setting needed its own key.

## What I did
Added `src/shuffle.ts` (with the clamp), `loadShuffle`/`saveShuffle`, the checkbox in the `.actions` div, and the shuffle in `startReview()` when the setting is on. Updated the README (description and Backup). Added tests for shuffle, storage and the UI. `npm test` gives 216 passing (was 203) and `npm run build` succeeds. I did not run the app in a browser; the sandbox forbids ports, so the UI is covered by jsdom tests only.

## Where I deviated and why
None.

## My score for the spec I received (1–5) and why
5. Precise, small, and the hand-computed `[2, 3, 4, 1]` was right. The warning about `fc.settings` saved me from a bug.

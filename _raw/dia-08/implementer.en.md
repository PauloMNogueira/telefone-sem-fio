## What I received
A small, precise spec: show when the next review is, on the complete screen and in the deck summary when nothing is due. The Day 7 code was clean and pure functions were easy to extend.

## What I did
Added `daysBetween` (UTC) to `scheduler.ts`, and `nextReview` / `formatNextReview` (with a local `plural`) to `today.ts`. `renderSummary()` appends the line only when `due === 0`; a new `#next-review` paragraph in `#complete` is filled in `renderCard()`. Added README sentence and 9 tests (88 total). `npm test` and `npm run build` both pass; I ran them (after `npm install`, since node_modules was missing).

## Where I deviated and why
Only trivia: the element starts `hidden`, I added an extra undo/stale-line test, and an explicit "no Next review when due" test. All listed in DEVIATIONS.md.

## My score for the spec I received (1–5) and why
5. Clear requirements, exact strings, verifiable criteria, sensible scope. Nothing was ambiguous.

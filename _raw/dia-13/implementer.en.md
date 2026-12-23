## What I received
A clear spec: add a filter box to the Cards list (pure `foldText`/`matchesFilter`) and restore focus when the list editor closes.

## What I did
Added the two pure functions, the filter markup and CSS, `data-id` on rows, the `Cards (M of N)` summary, the empty message, and a `focusListRow` helper used by Cancel, Escape and Save (Load/Import don't move focus). Added 15 tests; 142 pass and the build is clean. I couldn't open a browser, so everything is verified through jsdom only.

## Where I deviated and why
Nowhere.

## My score for the spec I received (1–5) and why
5. Precise, with exact expected values and tests; the sample count (`an` → 5) was correct.

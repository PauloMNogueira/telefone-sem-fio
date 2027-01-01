## What I received
A small spec: fix the trap where a remembered section kept filtering the deck when the Study dropdown was hidden, and show due counts in the dropdown options.

## What I did
`effectiveSection()` now returns All cards when there are fewer than two section names, without touching `fc.section`. I added `renderSectionCounts()`, called from `renderSummary()`. It updates the option texts in place with `(N due)` and leaves the selection alone. I updated the README and the tests. `npm test` gives 253 passing and `npm run build` is clean.

## Where I deviated and why
I merged spec tests 1 and 2 into one test, because the second continues from the first. That makes 5 new tests instead of 6. I also changed the one expected `options()` value the spec named.

## My score for the spec I received (1–5) and why
4. It was precise and small, and it explained the trap well. The exact expected values made testing easy. The only friction was that tests 1 and 2 overlap.

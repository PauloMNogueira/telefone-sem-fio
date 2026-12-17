## What I received
A spec to make Hard, Good and Easy produce different intervals in the SM-2 scheduler, with a table of worked examples and a list of tests.

## What I did
Changed `review()` in `src/scheduler.ts`: Hard, Good and Easy now give different intervals, with named constants for the factors. Added tests: the five-row table, an ordering property over a grid, and an Easy-on-new-card due date. Updated the UI tests and the README. 79 tests pass and the build succeeds.

## Where I deviated and why
I didn't deviate. One existing `previewIntervals` test expected `easy: 1` for a new card. The spec didn't list it, but its new rule makes it wrong, so I updated it.

## My score for the spec I received (1–5) and why
5. The spec was precise, its worked examples matched the code on the first run, and it explained why it overrode the earlier "don't change the algorithm" advice. It missed one affected test, which is minor.

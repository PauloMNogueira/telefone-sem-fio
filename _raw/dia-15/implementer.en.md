## What I received
A spec for a "Reviews coming up" forecast: a pure `forecastDue` function, a small list in the deck view, tests, and one tightened Day 14 assertion.

## What I did
Added `src/forecast.ts`, the `#forecast` markup, `renderForecast()` called from `renderSummary()`, a little CSS, a README sentence, 7 unit tests and 4 UI tests, plus the stronger "which state was removed" assertion. 167 tests pass and the build succeeds. I had to run `npm install` first because node_modules was absent.

## Where I deviated and why
Nowhere. One small choice: I hide the block using the total of all counts, which is equivalent to "no card has a state".

## My score for the spec I received (1–5) and why
5. Precise, small, with testable acceptance criteria and clear edge cases (overdue, orphans, new cards). Nothing needed guessing.

## What I received

A spec to add a read-only, collapsible "Cards" table to the deck view: line, front, back, next due, interval. It included a pure `describeCards` function and 12 tests. The code base was healthy (103 tests, build green).

## What I did

- Added `src/overview.ts` with the pure `describeCards`.
- Added the `<details id="card-list">` to `index.html`. `app.ts` fills only the `<tbody>` from `renderSummary()`, using `textContent`, so the open state survives re-renders.
- Added minimal CSS and one README paragraph.
- Added 7 unit tests and 5 UI tests. Result: 115 tests pass and the build succeeds.

My first attempt at one big shell command was rejected by the sandbox, so I redid the edits one file at a time with the edit tools. Nothing had run, so no state was lost.

## Where I deviated and why

None.

## My score for the spec I received (1–5) and why

5. It was precise: exact label strings, the exact first row (`2, France, Paris, New, —`), a clear place to hook the render, and a sensible out-of-scope list. I found nothing to disagree with.

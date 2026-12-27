## What I received
A clear spec: add a per-day grade count (`fc.activity`), a pure `streak` function, and a "Reviewed today: N. Streak: D days." line in the deck view. Tests were enumerated one by one.

## What I did
Added `src/activity.ts` (pure `addGrade` and `streak`), `loadActivity`/`saveActivity` in storage, a hidden `#activity` paragraph, and wiring in `app.ts`: grades are counted, the count is part of the Undo snapshot, and `renderActivity()` runs from `renderSummary()`, `showDeckView()` and the end of `init()`. Added 14 tests (192 total) and README text. `npm test` and `npm run build` pass.

## Where I deviated and why
Nowhere. One small thing: the first tool calls were blocked by the harness for quote/brace patterns in a shell heredoc, so I wrote test snippets with the file tool and concatenated them.

## My score for the spec I received (1–5) and why
5. Precise, with exact strings, exact placement of each call, and a clear note about not changing `renderSummary()` behaviour. Nothing was ambiguous.

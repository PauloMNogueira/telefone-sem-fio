## What I received
A clear, small spec: show the interval each grade would give on the buttons, and a grade summary on the complete screen. The code was in good shape (65 tests passing, pure scheduler, immutable session).

## What I did
Added `previewIntervals` and `formatInterval` to `scheduler.ts` (pure, `review` untouched). In `app.ts`, `reveal()` fills a new `.interval` span in each grade button. History entries now store the grade, and the complete screen builds its summary from `history`, so undo stays correct with no extra counter. Added 7 tests (scheduler and UI) and two README sentences. `npm test`: 72 passing. `npm run build`: OK. I had to run `npm install` first because node_modules was absent.

## Where I deviated and why
Nowhere. DEVIATIONS.md says "None."

## My score for the spec I received (1–5) and why
5. Exact file and element names, expected strings and the reasoning behind edge cases (Math.round on 45/30, old easiness). It was implementable with no guessing.

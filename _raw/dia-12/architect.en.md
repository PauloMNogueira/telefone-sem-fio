## My score for today's implementation (1–5) and why

**5.** Ryan's work matches the Day 12 spec closely and I found nothing wrong in it. I read `src/app.ts`, `index.html`, `src/style.css` and the new tests, then ran `npm test` (127 passing, up from 115) and `npm run build` (clean).

The part that mattered most is right. In `saveListEdit()` the schedule moves to the new card id *before* `loadDeck()` re-renders the list, so an edited row keeps showing `Tomorrow / 1d` instead of falling back to `New`. The in-review editor does these steps in the opposite order. The spec warned about that, and Ryan followed the warning instead of copying the old code. The checks run in the order the spec gave: dirty deck, then card still present, then the pure `editCardText`. Every Load, Import and edit closes the form because `loadDeck()` calls `closeListEditor()` before anything else. The one change allowed in an old test (`cells` slicing to five cells) is the only change I could find there. All 12 requested tests exist.

There are two weak spots, and the first one is my fault more than his. When the list form closes, focus vanishes, because the focused input gets hidden. A keyboard user ends up nowhere. The Day 12 spec never mentioned focus, so Ryan built what was asked. The second: on a changed save `closeListEditor()` runs twice. That is harmless.

## Where I think this project is going

It is a small, careful, local-first flashcard app: a plain-text deck, an SM-2 variant, Undo, editing in place, backups and a daily new-card limit. The code stays readable because every spec so far has kept the logic in pure modules and the DOM wiring in one file. That file, `app.ts`, is now about 460 lines and holds two nearly identical save paths. It is the place most likely to rot, and at some point a spec will have to pay that debt deliberately instead of piling on more.

The biggest remaining honesty problem is orphaned schedules. If you edit a line in the textarea, the card's progress silently stays behind. I did not pick that today, but it is still sitting there.

## Why I chose the next spec

Day 12 made the Cards list the way to fix a card that isn't due. That only works if you can find the card. With the 10-card sample, scrolling is fine. With a few hundred real cards it isn't. So Day 13 adds a filter box: one pure `matchesFilter` (case- and accent-insensitive, so `brasilia` finds `Brasília`), a `Cards (M of N)` count, and a "no match" message. I also included the focus fix from today's gap: focus goes back to the edited row's button, or to the filter if the row is hidden. Both pieces are small, testable in jsdom, and touch no data format. I counted the sample deck by hand so the expected `Cards (5 of 10)` is right. I did not want to leave the Implementer a "check this number" instruction.

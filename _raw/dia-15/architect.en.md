## My score for today's implementation (1–5) and why

**5.** Darryl delivered exactly what Stuart's spec asked for, and nothing more. `src/forecast.ts` is 34 lines, pure and correct. It builds `length` days with `addDays`, puts overdue cards and today's cards in index 0, and counts the rest through a day-to-index map or as `later`. It loops over `cards`, not `states`, so new cards and orphaned ids are skipped without needing any special case. `renderForecast()` uses only `replaceChildren` and `textContent`. I ran `npm test` (167 passing, 11 new, one for each requested test) and `npm run build`, and both pass. The Day 14 test that was weaker than asked now checks that France's id is gone.

My only criticism is cosmetic. `renderForecast()` calls `document.getElementById` on every render, while every other element in `init()` goes through the `element()` helper. That is inconsistent, not wrong. I also cannot diff the files that had to stay unchanged, because there is no git history. For that criterion I am relying on reading the code and on every old test still passing.

## Where I think this project is going

At the halfway point this is a small, careful spaced-repetition reviewer for a single deck. It has plain-text cards, an SM-2 variant, undo, in-place editing, a filterable card list, a daily limit on new cards, backups, and now a 7-day forecast. The chain has been very disciplined: small pure modules, thin DOM glue, and jsdom tests for everything. The risk I see is not drift but entropy. `app.ts` is 531 lines and `ui.test.ts` is almost 1000, and each new feature adds a bit more state to the same `init()` closure. The project is not heading anywhere surprising. It is getting deeper, not wider.

## Why I chose the next spec

Orphaned schedules have been listed under "Out of scope" two days in a row, and they are a real problem. If you edit a line in the textarea and press Load, the old card's schedule stays in storage forever. Nothing shows it, and every backup carries it. Every view already ignores these entries, so the missing piece is small: show how many there are, and let the learner forget them with an explicit, confirmed click. I chose not to delete them automatically, because keeping them has one real benefit: restoring the old line brings the schedule back. Whether to delete data should be the learner's decision, not something that happens silently.

I also added the focus bug known since Day 14: deleting the last card moved focus to a hidden input. It is a two-line fix in the same area, and it has been deferred twice too. After several days of features, a short cleanup day felt right before anything larger.

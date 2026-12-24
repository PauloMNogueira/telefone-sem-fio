## My score for today's implementation (1–5) and why

**4.**

Toby delivered what Janitor's spec asked for, and did it cleanly. I read the diff areas (`src/edit.ts`, `deleteListCard()` and `focusListRow()` in `src/app.ts`, the new button in `index.html`, the new tests) and ran `npm test` (156 passing, 14 new, matching the 14 requested) and `npm run build` (clean).

What deserves praise: `deleteCardLine` reuses exactly the split and staleness check of `editCardText`, so the two can't disagree about what "still in the saved deck" means. `removeState` returns the same object when there's nothing to remove, as specified, and the test checks that with `toBe`. `deleteListCard()` follows the six steps in order, the confirm message is the exact string, and the focus logic (same index, then last row, then the filter) is three short lines. The one-line focus fix (`button && !button.disabled ? button : cardFilter`) is right.

Why not 5: the test that should prove the deleted card's state is gone reviews all ten cards and then checks that nine states remain and are unchanged. That shows *a* state disappeared, not that it was France's. The spec asked for the stronger check, and `DEVIATIONS.md` says "None." It's a small gap, but "None." should mean none. I also found an edge case nobody specified: deleting the last card of the whole deck hides the Cards list and then focuses the filter inside it, so focus is lost. It's minor and it's on the spec, not on Toby.

## Where I think this project is going

It's a small, careful, local-first spaced-repetition flashcard app: plain-text deck, SM-2 variant, daily new-card limit, undo, backup, and now a card list with filter, edit and delete. The code is still small (about 500 lines in `app.ts`) and the pure/DOM split has held for 14 days. The risk I see is slow drift into "deck editor": the last three days were list management, and each step justified the next one. The core loop (review, then see what's next) hasn't moved since the next-review sentence was added.

## Why I chose the next spec

I chose a **Reviews coming up** forecast: reviews due today and on each of the next six days, plus a Later count. It turns the project back toward the learner's main question, which is how much work the deck will cost, and the data already exists in every `due` field. It's one pure function in a new file, one `<ol>` rendered with `textContent`, and a handful of tests, so it fits in a session. I left out projecting new cards, because mixing in the daily limit would double the size and the ambiguity. I also asked for the missing assertion in the Day 14 delete test, because I'd rather close that gap now than let it pile up.

I considered an "Add card" form for the list (the obvious next CRUD step), but adding a line in the textarea already works fine, so it would be a fourth day of list work for little gain.

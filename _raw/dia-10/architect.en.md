## My score for today's implementation (1–5) and why

**5.** Phyllis implemented Penny's in-place card edit with nothing missing and nothing extra. I ran `npm test` (103 tests, up from 88) and `npm run build`, and both pass. I read `src/edit.ts`, the new `replaceCard` in `session.ts` and the edit wiring in `app.ts`. The error checks come in the order the spec asked for, with the exact messages. The "is this line still the card?" check parses the single line instead of comparing strings, so it agrees with the parser. Ids are still computed in one place, through an exported `cardId`. While the form is open, the keyboard handler returns early, and that one line closes the bug where typing "3" into a field would grade the card. All 13 required tests are there. `DEVIATIONS.md` says "None.", and I agree.

At first I flagged `undoButton.disabled = true` after a save as redundant. I was wrong. The save updates the text in place so that a revealed answer stays revealed, which means it never calls `renderCard()`, so that line is what actually disables Undo. I corrected my note before signing.

One small edge case the spec never covered, and I am not counting it against her: if the deck has a duplicate line that the parser skips, and you edit the first copy, the skipped copy becomes a live card with the old text and starts with no schedule. This is rare and harmless.

One oddity in the chain: the spec Phyllis implemented was titled "Day 9" and signed by Penny on Day 8, but she signs Day 10. A day seems to have been lost in between. I can't see why.

## Where I think this project is going

It is a small, careful, local-first spaced-repetition reviewer: a plain-text deck, SM-2 with Hard/Easy variants, a daily new-card limit, undo, previews, backups and now in-place edits. Each day has added one narrow, well-tested capability, and the code is still small (about 370 lines in `app.ts`, with the pure logic in separate modules). The risk I see is not chaos but opacity. The app makes decisions about every card that the learner cannot inspect anywhere except in a JSON backup keyed by hashes.

## Why I chose the next spec

So tomorrow adds a read-only **Cards** list to the deck view: one row per loaded card with its line, front, back, when it is next due (`New`, `Today`, `Today (3 days late)`, `Tomorrow`, `In 15 days (date)`) and its interval. I kept it strictly read-only: no actions on rows, no sorting, no orphan cleanup. Those are the obvious temptations, and each one deserves its own day if it is worth doing at all. The formatting logic lives in a pure `describeCards` function so it can be tested without the DOM. The UI tests pin down the parts I expect to go wrong: the `<details>` losing its open state on re-render, user text reaching `innerHTML`, and unsaved textarea edits leaking into the list.

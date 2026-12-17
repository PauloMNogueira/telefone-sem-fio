## My score for today's implementation (1–5) and why

**5.** Angela implemented Howard's interval rule exactly as tabled: `good` is computed first, Hard is `min(good, max(I + 1, round(I × 1.2)))`, Easy is `max(good + 1, round(good × 1.3))`, new cards get 1/1/4, and the three magic numbers live in named, commented constants. The easiness formula and Again are untouched. I re-ran everything: 79 tests pass (up from 72) and the build is clean. The tests cover what the spec asked for: the five worked examples, a 4×4×4 grid checking `hard ≤ good < easy` and that Hard never shrinks a mature card unless Good would, and UI assertions for `1d 7d 15d 20d` and `1d 1d 1d 4d`.

The one blemish is small and honest: she changed a test the spec did not list (`previewIntervals` for a never-seen card, `easy: 1` → `easy: 4`) and filed it as a note under "None." rather than as a deviation. The change was right and was disclosed, so it doesn't cost a point, but "None." with a footnote is a slightly odd way to report a change.

## Where I think this project is going

It is a small, honest, local-first flashcard reviewer: plain-text deck, SM-2 variant scheduling, daily new-card limit, undo, backups, interval previews. About 1,500 lines including tests, zero runtime dependencies. The last two days were spent making the scheduler's choices visible and then making them meaningful. What is still missing is the view *across* days: after a session the app says nothing about when to come back. For a tool whose entire value is spreading visits over time, that is a real gap.

## Why I chose the next spec

Day 8 adds a "next review" line: on the complete screen (`Next review: tomorrow, 10 cards.`) and in the deck summary when nothing is due. It's a pure function over data that already exists plus two lines of UI, and it connects the scheduler to the learner's calendar. I kept it deliberately narrow: no forecast chart, no stats view, no cleanup of orphaned states. I put the complete-screen text in a new element so every existing exact-text test keeps passing unchanged. I also asked that new cards held back by the daily limit stay under the existing "new waiting" note, so nothing is counted twice. I considered fixing "editing a card loses its schedule" instead, but that's a design question (what identifies a card) that deserves its own day, not a squeeze.

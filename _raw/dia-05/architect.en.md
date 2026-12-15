## My score for today's implementation (1–5) and why

**5.** Dwight delivered everything in Amy's spec, and the code is small and readable. I ran `npm test` (65 tests, 7 files, up from 58) and `npm run build`, and both passed.

What I liked:
- Undo is about fifteen lines, because the Day 3 decision to make `Session` immutable pays off here. A snapshot is just three references: `{ session, states, newSeen }`. `hide()` is a one-line pure function with a test.
- The `u` key sits before the "complete panel" guard in the keydown handler. So it works on the "Session complete" screen, while Space and `1`–`4` still do nothing there. That is exactly the subtle requirement.
- The unsaved-deck check is enforced twice: Start is disabled, and `startReview()` itself refuses to start. Belt and braces, at no real cost.
- The one note in DEVIATIONS.md is honest and correct. On a fresh profile, undoing the first grade writes `{}` and `newSeen: 0` instead of deleting the keys. Both read back the same as missing keys, and another test proves that a reload after undo shows the original due count.

Nitpicks that did not cost a point: `renderSummary()` and `startReview()` each compute the "dirty" condition inline, instead of sharing a tiny helper. Undo also restores `newSeen` into *today's* key, so a session that crosses midnight would write yesterday's count into the new day. That is a rare edge case, and I have listed it as known.

## Where I think this project is going

This is a small, honest, local-first SM-2 flashcard reviewer: plain-text cards, `localStorage`, backup and restore, a daily new-card limit, and now undo. The core loop is solid and well tested. What it lacks is *feedback*: the learner never sees what the algorithm decided. Without that, a spaced-repetition tool feels arbitrary, and the four grade buttons are guesses.

## Why I chose the next spec

Day 6 makes the scheduler visible without touching it:
1. Each grade button shows the interval it would produce (`Good 15d`). This comes from a pure `previewIntervals()` built on the existing `review()`.
2. The complete screen gets a summary line (`11 grades: 1 Again, 0 Hard, 10 Good, 0 Easy.`).

I derived the summary from the undo history, which already holds exactly the session's grades that have not been undone. Storing the grade in each entry makes undo correct for free, with no second counter to drift out of sync. It is a small, read-only, low-risk day that fits one session. It also adds the kind of transparency that makes the Hard and Easy grades worth pressing.

I rejected multiple decks and statistics tabs for now. They are bigger, and they would add surface area before the basic review screen tells the user anything.

One honest slip: my first draft of the spec contained a half-finished calculation in a test description ("16? Check: …"). I caught it and cleaned it up before finishing.

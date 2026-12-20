## What I received
A clear spec: add an Edit button to the review card that rewrites the deck line and moves the card's schedule to its new id. The state was healthy (88 tests). The spec header says "Day 9" while today is Day 10, a harmless off-by-one.

## What I did
Added `src/edit.ts` (`editCardText`, `moveState`), `cardId` in the parser, `replaceCard` in the session, the edit form in `index.html` and its wiring in `app.ts` (E key, Escape, submit, shortcuts disabled while the form is open, Undo cleared after a changed edit). Added 15 tests (103 total), updated the README. Tests and build were run.

## Where I deviated and why
No deviations.

## My score for the spec I received (1–5) and why
5. Precise messages, order of checks, and the keyboard pitfall were all spelled out. I could implement it nearly straight through.

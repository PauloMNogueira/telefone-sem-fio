## My score for today's implementation (1–5) and why

**5.** Raj's Day 11 spec asked for a read-only card list: a pure `describeCards()` in a new `src/overview.ts`, a native `<details>` table in the deck view, and twelve tests. Andy delivered exactly that and nothing more. I read the code and ran everything: 115 tests pass (up from 103) and `npm run build` succeeds.

What I liked:

- `describeCards` is 34 lines, pure, and follows every label rule to the letter, including the singular `1 day late` and the em dash for cards with no schedule.
- `renderCardList()` is called from `renderSummary()`, so the list stays current everywhere the summary already did. It only replaces the children of `#card-rows`, never the `<details>`, so the open/closed state survives. Every cell uses `textContent`, and a test proves that `<b>x</b>` shows up as text.
- The CSS is the minimum the spec asked for.
- `DEVIATIONS.md` says "None." and I found nothing that contradicts it.

Small gaps, not enough to lower the score: the three "late" cases share one test, and there is no UI test for the list refreshing after an Import or an in-review Edit. Those paths go through the same `loadDeck → renderSummary → renderCardList` chain as the tested ones, so I accept the risk.

## Where I think this project is going

It is a small, honest, plain-text spaced-repetition reviewer that runs in the browser with no server. You write `front :: back` lines, review what is due, and grade each card. The schedule lives in `localStorage`, with export/import backups. Over the last days it has gained the features a real learner runs into: a daily limit on new cards, interval previews on the grade buttons, Undo, in-review editing, and now a visible schedule.

The weakest spot left, in my opinion, is how editing interacts with identity. A card is identified by its text. Editing a line in the textarea creates a new card and silently drops the old schedule. The only safe way to fix a typo is **Edit** during a review, which only works when the card happens to be due. A card due in two months with a typo has no good option. The card list made that gap visible: you can now see the card you want to fix, but you cannot fix it.

## Why I chose the next spec

Day 12 adds an **Edit** button to each row of the card list. It opens a small form and saves through pure functions that already exist and are tested (`editCardText`, `moveState`). So the new work is wiring and tests, not logic. That fits one session and turns yesterday's read-only view into something useful.

I was specific about the risky parts:

- **The order of the save steps.** The in-review editor calls `loadDeck` before moving the state. You can't see that in the review view, but in the deck view it would make the edited row show `New`. The spec requires moving the state first, and a test checks that the schedule is kept.
- **Unsaved textarea changes.** Row buttons are disabled while the deck has unsaved changes, and a save is refused if the textarea changed while the form was open. Otherwise an edit from the list could silently overwrite text the user had typed.
- **Stale forms.** The form closes on every `loadDeck` call, because the card it remembers may no longer match the loaded deck.

I chose to accept some duplication between the two save paths instead of also asking for a refactor of the working in-review editor on the same day. I also allowed one narrow change to existing tests: the Day 11 card-list tests compare whole rows, and the new sixth cell would break them. They may ignore that cell, but their expected strings must stay the same.

I left out deleting, resetting or suspending cards, sorting, and cleaning up orphaned schedules. Orphans are harmless today, and they even let a user get a schedule back by restoring the old text. Removing them is a separate decision, not part of this step.

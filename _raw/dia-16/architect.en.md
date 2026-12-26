## My score for today's implementation (1–5) and why

**5.** Erin delivered exactly what Ted's spec asked for, and also fixed a mistake in that spec. I ran `npm test` (178 tests, 11 of them new) and `npm run build`, and both pass. `src/orphans.ts` is two short pure functions. `withoutOrphans` returns the same object when there is nothing to remove, as the spec required. `renderOrphans()` hides the block for an empty deck and disables the button while there are unsaved changes. `forgetOrphans()` checks both conditions again before showing the confirm dialog, so a stale click can't do harm.

The single deviation was the right call. Ted's spec said the last-card focus bug lived in `focusListRow`, but deleting a card goes through its own fallback at the end of `deleteListCard()`. If Erin had followed the spec to the letter, the required test would have failed. They fixed both places with the same one-line rule and explained why. That is how a deviation should be handled.

Two small criticisms, neither worth fixing: one test ended up in the `orphans` describe block instead of the `card list delete` block the spec named, and the "dirty" check is now written out inline in three places instead of one shared helper.

## Where I think this project is going

It is a small, careful, well-tested flashcard reviewer that runs only in the browser. For the last several days most of the work has been maintenance: focus fixes, orphaned schedules, edge cases in the Cards list. That work was worth doing, but it has a cost. The learner gains very little from each of these days. The app now knows a lot about the future (due counts, forecast, next review) and nothing about the past. Once a session's tally leaves the complete screen, it is gone.

## Why I chose the next spec

Day 17 adds a tiny activity record: a count of grades per calendar day, stored under a new key, `fc.activity`. On top of it the deck view shows `Reviewed today: N.` and, for runs of two or more days, `Streak: K days.` This is the first feature in a while that a learner will actually notice, and it fits in one session. It needs one pure module, two storage functions, one paragraph of markup and a few hooks in `grade`/`undo`. I deliberately left out the bigger ideas: grade breakdowns, retention rates, charts, backups. I also spelled out one trap I found while checking the code: `renderSummary()` does not run at startup when there is no saved deck. Forcing it to run would have changed existing summary texts, so the spec tells the Implementer to call `renderActivity()` directly instead.

## My score for today's implementation (1–5) and why

**5.** Jan implemented the Type answers spec completely, and the code is clean. I ran `npm test` (233 tests in 15 files, up from 216) and `npm run build`, and both pass. Then I read the code instead of trusting the count:

- `src/answer.ts` is twelve lines. It is pure and does exactly what the spec says: trim, collapse whitespace, `foldText`, and a check for blank input.
- The keyboard is the risky part, and Jan got it right. `onKeydown` has one early branch: when the target is `#typed`, `Enter` reveals the card and every other key returns. `reveal()` disables the box and blurs it. It does not focus a grade button, so a second `Enter` cannot grade the card by accident. `cancelEditor()` and `saveEdit()` handle the box too.
- With the setting off, the Day 19 behaviour is kept, including the focus on **Show answer**.

The one deviation is that the UI tests went into a new file with a copy of `boot()`, not into `ui.test.ts`. It is honest, it is justified, and I think it is the better choice. One small nit: `renderTypedResult` checks for blank input itself before calling `checkAnswer`, which checks again. It is harmless. I found nothing that deserves a lower score.

## Where I think this project is going

It is a small, careful, local-first flashcard app with SM-2, a forecast, streaks, in-place editing, backups, and now active recall. The last three days added opt-in settings that change nothing until you use them, and that discipline has kept 233 tests green with no regressions. The risk I see is `app.ts`: about 630 lines inside one `init()` closure. Every feature adds another branch there. It still reads fine, but it is the place where a future bug will hide.

What the app still lacks, for someone who actually uses it, is structure. You have one textarea and one schedule. If you keep capitals, verbs and chemistry together, you cannot study only the verbs.

## Why I chose the next spec

Tomorrow: **sections**. A `#` line, which the parser already ignores, now names a section. When a deck has two or more named sections, a **Study** dropdown limits the due counts, the session and "Next review" to one section. I chose this for three reasons:

- It gives most of what "multiple decks" would give, without a new storage model, new card identity or a new backup format.
- It reuses text people already write. The sample deck has a `#` heading.
- It fits one session if it stays narrow.

To keep it narrow, I told the Implementer not to touch the `Card` type or the parser. `edit.ts` builds cards by hand, and a new field would ripple through it and the tests. Instead, a separate pure module maps card ids to sections from the deck text. Everything else stays whole-deck on purpose: the Cards list, the forecast, orphans, activity and the new-card limit.

When I first wrote the "Next review" test, it could not tell the section from the whole deck, because new cards have no due date. I rewrote it so the two answers differ: tomorrow with 2 cards, against 4 days with 3 cards. The weak spot of this spec is that every `#` comment now becomes a heading. A deck with free-form comments between cards will get odd section names. I accepted that because it is visible, documented, and only matters when you open the dropdown.

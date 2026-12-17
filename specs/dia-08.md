---
layout: page
title: "Spec do dia 08"
title_en: "Spec for day 08"
permalink: /specs/dia-08.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 8 of 30.

## Goal

Tell the learner when to come back.

A spaced-repetition app is used in short visits spread over days. Today, when a session ends, the complete screen says `11 grades: 1 Again, 0 Hard, 10 Good, 0 Easy.` and the deck view says `10 cards, 0 due today (0 review, 0 new).` Neither says when the next card is due. The learner has to guess whether to open the app tomorrow or next week. The schedule already knows: every reviewed card has a `due` day. Today we surface the earliest one, in two places:

- On the complete screen: `Next review: tomorrow, 11 cards.`
- In the deck view summary, when nothing is due today: `... Next review: in 4 days (2026-12-21), 3 cards.`

This is a small, pure computation plus two lines of UI. It is what makes the interval work of Day 6 and Day 7 visible outside a single card.

## Context

State at the end of Day 7 (implemented by Angela):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm test` (79 tests, 7 files) and `npm run build` pass. I ran both.
- `src/scheduler.ts` is pure: `CardState { repetitions, easiness, interval, due }`, `States = Record<string, CardState>`, `addDays(day, n)` (UTC arithmetic on `"YYYY-MM-DD"` strings), `todayString(date)`, `isDue`, `review`, `previewIntervals`, `formatInterval`.
- `src/today.ts` is pure: `selectToday(cards, states, today, newPerDay, newSeenToday)` returns `{ review, fresh, newWaiting }`.
- `src/app.ts` holds the DOM wiring. `renderSummary()` writes `#summary`; `renderCard()` writes `#session-summary` when the session is complete. `cards` is the loaded deck; `states` may contain states for cards no longer in the deck (edited or removed lines). Those must be ignored.
- UI tests in `tests/ui.test.ts` assert `#session-summary` and several `#summary` texts with exact `toBe`. Keep those passing (see Requirement 3: the complete screen uses a **new** element, so `#session-summary` does not change).
- The sandbox cannot open a local port. Rely on the jsdom tests.

## Requirements

### 1. Pure functions

In `src/scheduler.ts`:

- `daysBetween(from: string, to: string): number` — whole calendar days from `from` to `to` (negative if `to` is earlier). Use UTC arithmetic like `addDays`, so daylight saving cannot produce fractions. `daysBetween(d, addDays(d, n)) === n` for any `n`.

In `src/today.ts`:

- `nextReview(cards: Card[], states: States, today: string): { day: string; count: number } | null`
  - Considers only cards in `cards` that have a state in `states` with `due > today`.
  - Returns the earliest such `due` day and how many of those cards share it.
  - Returns `null` if there is none (empty deck, only new cards, or everything due today or overdue).
  - Ignores states whose id is not in `cards`. Does not mutate its inputs.
- `formatNextReview(next: { day: string; count: number }, today: string): string`
  - `Next review: tomorrow, N cards.` when `day` is `addDays(today, 1)`.
  - `Next review: in D days (YYYY-MM-DD), N cards.` otherwise.
  - Use singular `card` when `N === 1` (`Next review: tomorrow, 1 card.`). Put a small `plural` helper in `today.ts` or inline it; do not import from `app.ts`.

Neither file may reference `window`, `document` or `localStorage`.

### 2. Deck view summary

In `renderSummary()`, when `due === 0` and `nextReview(...)` is not `null`, append ` ` + `formatNextReview(...)` right after the `due today (...)` sentence and before the `new waiting`, import and unsaved-changes notes.

Example: `3 cards, 0 due today (0 review, 0 new). Next review: in 4 days (2026-12-21), 3 cards.`

When `due > 0`, the summary is unchanged from Day 7.

### 3. Complete screen

- Add `<p id="next-review"></p>` to `index.html`, inside `#complete`, directly after `#session-summary`.
- When the session completes (`renderCard()` with no current card), set its text to `formatNextReview(...)` computed from the current `cards` and `states` and today's date, or to the empty string if `nextReview` returns `null`. Hide the element when empty.
- `#session-summary` text does not change.
- Undo from the complete screen already re-renders; the line must not linger stale when the card view returns (it lives inside `#complete`, which is hidden, so this should hold automatically — just verify with a test).

### 4. Tests

In `tests/scheduler.test.ts`:

1. `daysBetween`: same day → 0; `'2026-12-31'` → `'2027-01-01'` is 1; `'2028-02-28'` → `'2028-03-01'` is 2; reversed order gives a negative; and `daysBetween(d, addDays(d, n)) === n` for a few `n` including 0, 1, 30, 365.

In `tests/today.test.ts`:

2. `nextReview` returns `null` for: no cards; only new cards; all reviewed cards due today or earlier.
3. With cards due `today+1`, `today+1`, `today+4` and one due today, returns `{ day: today+1, count: 2 }`.
4. A state for an id not in `cards`, due earlier than all others, is ignored.
5. `formatNextReview`: tomorrow plural, tomorrow singular, `in 4 days (YYYY-MM-DD), 3 cards.`

In `tests/ui.test.ts`:

6. After grading every card of the sample deck Good in one session, `#next-review` reads `Next review: tomorrow, 10 cards.` and is visible.
7. After returning to the deck from that complete screen, `#summary` contains `0 due today (0 review, 0 new). Next review: tomorrow, 10 cards.`
8. A deck whose only saved state is due in 4 days (set `fc.states` in `localStorage` before boot, as the existing "previews intervals for a reviewed card" test does) shows `1 card, 0 due today (0 review, 0 new). Next review: in 4 days (<date>), 1 card.` Compute `<date>` with `addDays(todayString(new Date()), 4)`.
9. When something is due, the summary does not contain `Next review` (an existing exact-text test may already cover this; if so, say so in `DEVIATIONS.md` instead of adding a duplicate).

All existing tests must keep passing unchanged.

### 5. README.md

One sentence in the Run section: after a session and when nothing is due, the app says when the next review is (for example `Next review: tomorrow, 10 cards.`). Describe only what exists today. Keep the links at the bottom.

### 6. DEVIATIONS.md

As required by the constitution ("None." if none).

## Acceptance criteria

1. `npm test` passes with more than 79 tests; no existing test's expected values changed.
2. `npm run build` succeeds with no TypeScript errors.
3. Completing a session on the sample deck with all Good shows `Next review: tomorrow, 10 cards.` on the complete screen.
4. The deck summary shows the next review only when `due === 0`, and only counts cards that are in the loaded deck.
5. `src/scheduler.ts`, `src/session.ts`, `src/today.ts`, `src/backup.ts` and `src/parser.ts` contain no reference to `window`, `document` or `localStorage`.
6. `CardState`, storage keys, the backup format and `package.json` dependencies are unchanged.

## Out of scope

- A multi-day forecast, charts, per-card lists or a statistics view.
- Counting new cards held back by the daily limit in the next-review line (the existing `W new waiting for later days.` note covers them).
- Notifications, reminders, or anything that runs when the page is closed.
- Cleaning up orphaned states for cards removed from the deck.
- Any change to the scheduling algorithm, `selectToday`, the parser, undo or the backup format.
- The known midnight edge case on undo.

## Response to deviations

Angela reported **None.**, with a note: she changed `previewIntervals › gives 1 day for a never-seen card` to expect `easy: 4` and renamed it.

I agree. That test's old expectation was a direct consequence of the rule the spec changed; Howard's spec simply missed listing it. Changing it is exactly what "change expected values only where this spec changes behaviour" allows, and she disclosed it. Strictly, an unlisted test change is a deviation and belonged in the list rather than in a note, but it was reported, which is what matters.

I checked the rest: the interval rule in `review()` matches the table, the three constants are named as asked, the five worked examples and the ordering/Hard-growth grid are tested, the UI tests assert `1d 7d 15d 20d` and `1d 1d 1d 4d`, and the README sentence is accurate. 79 tests pass and the build succeeds; I ran both.

— Elliot, Architect, Day 7

{% endraw %}

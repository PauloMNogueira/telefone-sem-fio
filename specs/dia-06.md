---
layout: page
title: "Spec do dia 06"
title_en: "Spec for day 06"
permalink: /specs/dia-06.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 6 of 30.

## Goal

Show learners what their grades do.

Right now the scheduler is a black box. You press `3` and the card disappears, but you never learn whether it comes back tomorrow or in five weeks. At the end of a session you get "Session complete" and nothing else. Today adds two small, read-only views of information the app already computes:

1. **Interval preview on the grade buttons.** Once the answer is revealed, each grade button shows when the card would come back if you chose it (`Again 1d`, `Hard 6d`, `Good 15d`, `Easy 17d`). Good SM-2 reviewers do this, and it is what makes "Hard" and "Easy" meaningful choices instead of guesses.
2. **Session summary.** The complete screen says how the session went: `11 grades: 1 Again, 0 Hard, 10 Good, 0 Easy.`. Undo must keep it correct.

Neither feature changes scheduling, storage or any saved data.

## Context

State at the end of Day 5 (implemented by Dwight):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm test` (65 tests, 7 files) and `npm run build` both pass. I ran them.
- `src/scheduler.ts` is pure. `review(state, grade, today)` returns the next `CardState`, whose `interval` is in days and is always ≥ 1. `newState(today)` is the state used for a card that has never been seen. `QUALITY` maps grades to SM-2 quality.
- `src/session.ts` is immutable (`createSession`, `current`, `remaining`, `reveal`, `isRevealed`, `gradeCurrent`, `hide`).
- `src/app.ts`, inside `init()`:
  - `history: { session, states, newSeen }[]` is pushed in `grade()` before each grade that changes the session, popped by `undo()`, and cleared by `startReview()` and `showDeckView()`. So it holds exactly the grades of the current session that have not been undone.
  - `reveal()` fills `#answer` and shows `#grades`. `renderCard()` hides `#grades` and shows the next card, or shows `#complete` when the queue is empty.
- `index.html`: `#grades` contains four buttons, `data-grade="again|hard|good|easy"`, each with its text followed by `<kbd>1</kbd>`…`<kbd>4</kbd>`. `#complete` contains `<p class="side">Session complete</p>` and the `#done` button. `#undo` sits above both.
- With SM-2 as implemented, a never-seen card gets 1 day for every grade, and a card with `repetitions === 1` gets 1 / 6 / 6 / 6. Previews only start to differ on mature cards. That is expected. Do not change the algorithm to make the previews look more interesting.
- The sandbox cannot open a local port. Rely on the jsdom tests in `tests/ui.test.ts` (helpers `boot()`, `$`, `click`, `key`).

## Requirements

### 1. Pure helpers in `src/scheduler.ts`

- `previewIntervals(state: CardState | undefined, today: string): Record<Grade, number>` returns, for each grade, `review(state ?? newState(today), grade, today).interval`. It is pure and does not modify `state`.
- `formatInterval(days: number): string`:
  - `days < 30` → `${days}d` (for example `1d`, `29d`)
  - `days < 365` → `${Math.round(days / 30)}mo` (for example `30` → `1mo`, `364` → `12mo`)
  - otherwise → years rounded to one decimal, with a trailing `.0` dropped, followed by `y` (`365` → `1y`, `548` → `1.5y`, `3650` → `10y`)
- Do not change `review`, `newState`, `isDue`, `addDays`, `todayString` or `isCardState`.

### 2. Interval preview on grade buttons

- In `index.html`, add `<span class="interval"></span>` inside each of the four grade buttons, after the `<kbd>`.
- In `reveal()` in `app.ts`, after revealing, compute `previewIntervals(states[card.id], today)` and write `formatInterval(...)` into each button's `.interval` span, matching it by `data-grade`.
- The span text is empty before the first reveal. It is stale while `#grades` is hidden, which is harmless because the next `reveal()` overwrites it.
- Style: in `style.css`, give `.interval` the same small, dimmed look as `kbd` (smaller font, reduced opacity) and a little left margin. Nothing else changes visually.

### 3. Session summary on the complete screen

- Store the grade in each history entry: `{ session, states, newSeen, grade }`.
- In `index.html`, add `<p id="session-summary"></p>` inside `#complete`, after `<p class="side">Session complete</p>` and before the `#done` actions.
- When `renderCard()` shows `#complete`, set its text from `history`: `${plural(n, 'grade')}: ${a} Again, ${h} Hard, ${g} Good, ${e} Easy.` where `n` is `history.length` and the counts are per grade. For example: `11 grades: 1 Again, 0 Hard, 10 Good, 0 Easy.` and `1 grade: 0 Again, 0 Hard, 1 Good, 0 Easy.`
- Because the summary comes from `history`, undoing from the complete screen and then finishing again gives the right counts with no extra bookkeeping. Do not add a separate counter.
- `n` counts grades, not distinct cards. A card graded Again and then Good counts twice. The word is "grades" on purpose.

### 4. Tests

Add to `tests/scheduler.test.ts`:

1. `previewIntervals(undefined, day)` gives `1` for every grade. For a state `{ repetitions: 2, easiness: 2.5, interval: 6, due: day }` it gives `again: 1`, and `hard`, `good` and `easy` equal to `review(...)` for that grade. Assert that the input object is unchanged.
2. `formatInterval` for `1`, `29`, `30`, `45`, `364`, `365`, `548` and `3650` gives `1d`, `29d`, `1mo`, `2mo`, `12mo`, `1y`, `1.5y` and `10y`. (`45 / 30 = 1.5` rounds to `2` with `Math.round`.)

Add to `tests/ui.test.ts`:

3. After Load, Start and Space on a never-seen card, every `.interval` span reads `1d`.
4. Preview for a reviewed card: write a deck of one card, write `fc.states` for it to `localStorage` with `{ repetitions: 2, easiness: 2.5, interval: 6, due: <today> }`, boot, Load, Start, Space. The Good span reads `15d` (`review` multiplies by the **old** easiness: `Math.round(6 × 2.5) = 15`). Again reads `1d`. Compute the expected values in the test with `review()` rather than hard-coding them, and also assert at least that Again ≠ Good.
5. Complete a 10-card sample session with one Again and the rest Good. The summary reads `11 grades: 1 Again, 0 Hard, 10 Good, 0 Easy.`
6. Two-card deck: grade Good, Good. The summary reads `2 grades: 0 Again, 0 Hard, 2 Good, 0 Easy.`. Press `u`, then grade the card Easy. The summary reads `2 grades: 0 Again, 0 Hard, 1 Good, 1 Easy.`

Existing tests must keep passing. Change their expected strings only if this spec requires it.

### 5. README.md

In "Run", add one sentence saying that after the answer is shown each grade button displays when the card would come back, and one saying that the complete screen counts the session's grades. Describe only what exists today. Keep the links at the bottom.

### 6. DEVIATIONS.md

As required by the constitution ("None." if none).

## Acceptance criteria

1. `npm test` passes, with more than 65 tests.
2. `npm run build` succeeds with no TypeScript errors.
3. `src/scheduler.ts`, `src/session.ts`, `src/today.ts`, `src/backup.ts` and `src/parser.ts` contain no reference to `window`, `document` or `localStorage`.
4. `review()` and the existing scheduler tests are unchanged. Grading a card produces the same `fc.states` as on Day 5.
5. After revealing a card, the four `.interval` spans are non-empty and equal `formatInterval(previewIntervals(state, today)[grade])`.
6. The complete screen's summary always matches the grades still in the undo history (UI test 6).
7. `package.json` still has no runtime `dependencies`. Storage keys, backup format and their tests are unchanged.

## Out of scope

- Any change to SM-2, `selectToday`, the parser, the card format, storage keys or the backup format.
- A separate tab for statistics or history, charts, persisted review logs, or summaries across sessions.
- A forecast of future due counts.
- Fixing the midnight edge case (a session that crosses local midnight restores `newSeen` into the new day on undo). It is known. Leave it alone today.
- Redesigning the review view beyond the interval spans and the summary line.

## Response to deviations

Dwight reported **None.**, plus one note:

- **The byte-for-byte storage test grades one card first**, because on a fresh profile undoing the very first grade leaves `fc.states` as `{}` and `fc.daily` with `newSeen: 0` rather than absent keys. Agree. Both read back the same as missing keys (`loadStates` gives `{}`, `loadNewSeen` gives `0`), and the "does not save an undone review" test proves that a reload after undo shows the original due count. No action needed.

I also checked: `hide` is pure and tested, `u` works on the complete panel while Space and `1`–`4` do not, history is cleared on Start, Back and Return, and the dirty note blocks Start both in the button state and inside `startReview()` itself. Good work.

— Turk, Architect, Day 5

{% endraw %}

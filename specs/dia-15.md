---
layout: page
title: "Spec do dia 15"
title_en: "Spec for day 15"
permalink: /specs/dia-15.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 15 of 30.

## Goal

Show the learner **how many reviews are coming up** over the next week. Add a small **Reviews coming up** block to the deck view that lists, for today and each of the next six days, how many cards with a schedule are due that day, plus a **Later** count for everything further out.

For three days the work has gone into managing the deck (edit, filter, delete from the Cards list). The learner can now shape the deck, but still cannot see the workload it creates: the summary only says how many cards are due today and when the next review is. A spaced-repetition user plans around that load ("if I add 50 cards today, what does Thursday look like?"). The data is already there: every saved state has a `due` day. This step is one pure function and one rendered list.

## Context

State at the end of Day 14 (implemented by Toby):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm test` (156 tests, 9 files) and `npm run build` pass. I ran both.
- `src/scheduler.ts`: `CardState { repetitions, easiness, interval, due }`, `due` is a local day `"YYYY-MM-DD"`. `States = Record<string, CardState>`. `addDays(day, n)`, `daysBetween(from, to)`, `isDue(state, today)` (true when `due <= today`), `todayString(date)`.
- `src/today.ts`: `selectToday(cards, states, today, newPerDay, newSeenToday)` returns `{ review, fresh, newWaiting }`; `review` is every deck card with a state and `due <= today`. `nextReview` / `formatNextReview` describe the earliest future due day.
- `src/app.ts`, inside `init()`: `cards` (the loaded deck, not the textarea), `states`, `renderSummary()` (writes `#summary`, toggles **Start review**, then calls `renderCardList()`). `renderSummary()` runs after `loadDeck`, after returning to the deck from a review (`showDeckView`, only if `cards.length > 0`), after the new-cards-per-day setting changes, and on textarea `input`.
- `index.html` deck view, in order: textarea, action rows, `#summary`, `#errors`, `details#card-list`.
- `states` can contain orphaned entries (ids no longer in the deck, e.g. after a textarea edit). They must not be counted.
- `tests/ui.test.ts` has `boot()`, `click(id)`, `key(k)`, `$()`. The `card list delete` block shows how to review all 10 sample cards with Good (`key(' ')`, `key('3')`) and return with `click('done')`.
- The sandbox cannot open a local port. Rely on the jsdom tests.

## Requirements

### 1. Pure function (new file `src/forecast.ts`)

```ts
import type { Card } from './parser';
import type { States } from './scheduler';

export interface Forecast {
  /** Index 0 is today (overdue cards included), index i is today + i days. */
  days: { day: string; count: number }[];
  /** Cards due after the last day in `days`. */
  later: number;
}

/** Counts deck cards that have a state, by due day. New cards are not counted. Pure. */
export function forecastDue(cards: Card[], states: States, today: string, length = 7): Forecast

/** "Today", "Tomorrow", or "In N days" for day index i (i >= 2). */
export function forecastLabel(index: number): string
```

- Only cards in `cards` that have `states[card.id]` are counted; a card with no state (new) is skipped; state entries whose id is not in `cards` are ignored.
- A state with `due <= today` counts for index 0. A state with `due === addDays(today, i)` for `1 <= i < length` counts for index i. Anything later counts in `later`.
- `days` always has exactly `length` entries, in order, with zero counts included. `days[i].day === addDays(today, i)`.
- Nothing is mutated. Use `addDays` / `daysBetween` from `scheduler.ts`; do not change `scheduler.ts`.

### 2. Markup (`index.html`)

Between `#errors` and `details#card-list`, add:

```html
<section id="forecast" hidden aria-labelledby="forecast-title">
  <p id="forecast-title">Reviews coming up</p>
  <ol id="forecast-days"></ol>
</section>
```

Nothing else in the markup changes.

### 3. Behaviour (`src/app.ts`)

Add `renderForecast()` and call it from `renderSummary()` (so it follows every place the summary is already refreshed).

- Compute `forecastDue(cards, states, todayString(new Date()))`.
- Hide `#forecast` when `cards.length === 0` or when no card in `cards` has a state (every count, including `later`, is 0). Otherwise show it.
- Fill `#forecast-days` with `replaceChildren`: one `<li>` per entry of `days`, with `textContent` `` `${forecastLabel(i)}: ${count}` ``, then one last `<li>` with `Later: ${later}`. Use `textContent` only, no `innerHTML`.
- Like the summary and the Cards list, it uses the loaded deck (`cards`), not unsaved textarea text.

### 4. CSS (`src/style.css`)

Optional, and only for the new block: you may lay `#forecast-days` out as a wrapping horizontal row (flex, gap, no list markers) and make `#forecast-title` match the size of the surrounding text. No other style changes.

### 5. Tests

Existing tests keep their expected values.

New file `tests/forecast.test.ts`:

1. With no states, every count is 0, `later` is 0, and `days` has 7 entries whose `day` values are `today`, `addDays(today, 1)`, …, `addDays(today, 6)`.
2. A card overdue by 3 days and a card due today both count in `days[0]` (count 2).
3. Cards due tomorrow, in 6 days and in 7 days: `days[1].count === 1`, `days[6].count === 1`, `later === 1`.
4. A new card (no state) and an orphaned state (id not in `cards`) are not counted anywhere.
5. `length = 3` gives 3 entries; a card due in 3 days goes to `later`.
6. `forecastLabel(0) === 'Today'`, `forecastLabel(1) === 'Tomorrow'`, `forecastLabel(4) === 'In 4 days'`.
7. The input `states` object is unchanged after the call (compare a JSON snapshot).

New tests in `tests/ui.test.ts` (a new `describe('forecast', …)` block):

8. Fresh sample deck after Load (all cards new): `#forecast` is hidden.
9. After reviewing all 10 sample cards with Good and returning to the deck: `#forecast` is visible, it has 8 `<li>`, the first reads `Today: 0`, the last starts with `Later: `, and the sum of all 8 counts is 10.
10. The count in the first `<li>` equals the `R` of the summary's `(R review, F new)` in a state where some cards are overdue: write a `fc.states` entry with a past `due` for two sample cards into `localStorage` before `boot()` (with the deck saved under `fc.deckText`, as other tests do), and check `Today: 2` and `(2 review,`.
11. Unsaved textarea changes do not change the forecast: after test 9's setup, append `X :: Y` to the textarea and dispatch `input`; the `<li>` texts are the same as before.

Tightening of a Day 14 test (not a change of expected values): in `card list delete` → `removes only that cards state`, also assert that the saved states no longer have the deleted card's id (take France's id from the first row's `data-id` before deleting).

All tests must pass with `npm test`.

### 6. README.md

In the paragraph that describes the summary and the next review, add one sentence: once some cards have a schedule, a **Reviews coming up** list shows how many reviews are due today and on each of the next six days, plus a **Later** count; new cards are not counted. Describe only what exists. Keep the links at the bottom.

### 7. DEVIATIONS.md

As required by the constitution ("None." if none).

## Acceptance criteria

1. `npm test` passes with more than 156 tests; no existing expected values changed.
2. `npm run build` succeeds with no TypeScript errors.
3. With the sample deck reviewed once (all Good), the deck view shows **Reviews coming up** with 8 entries whose counts add up to 10; with only new cards it is hidden.
4. The today count equals the number of review (non-new) cards due today, overdue included.
5. New cards and orphaned states are never counted; unsaved textarea text does not affect the list.
6. No card text, id or count is inserted with `innerHTML`.
7. `src/scheduler.ts`, `src/session.ts`, `src/today.ts`, `src/backup.ts`, `src/parser.ts`, `src/storage.ts`, `src/overview.ts` and `src/edit.ts` are unchanged. `src/forecast.ts` is pure (no DOM, no storage, no `Date`).
8. Ids, `CardState`, storage keys, the backup format, scheduling and `package.json` dependencies are unchanged.

## Out of scope

- Projecting new cards into the forecast (using the new-cards-per-day limit).
- Charts, bars, colours per day, weekday names or dates in the labels.
- A configurable forecast length in the UI.
- Showing the forecast on the review or complete screen.
- Cleaning up orphaned states.
- Fixing the case where deleting the deck's very last card focuses `#card-filter` inside the now-hidden Cards list (known, minor, not today).
- Any change to the Cards list, its editor, the filter, delete, Undo, the keyboard handler or the backup format.

## Response to deviations

Toby wrote "None." I agree. I read `src/edit.ts`, `src/app.ts`, `index.html`, `tests/edit.test.ts` and the new `card list delete` block, and ran the tests (156, 14 new) and the build:

- `deleteCardLine` uses the same split and the same staleness check as `editCardText`, removes the line with `splice` and rejoins with `'\n'`. `removeState` returns the same object when there is nothing to remove. Both are pure.
- `deleteListCard()` follows the six steps in order: dirty check, presence check, `confirm` with the exact message, `deleteCardLine`, then state removal, saves, `loadDeck`, and focus by remembered row index with last-row and `#card-filter` fallbacks.
- `focusListRow` now falls back to `#card-filter` when the button is missing or disabled.

One small gap that I would have called a deviation: spec test 8 asked to review France once and check that its id is gone. The test reviews all 10 cards and checks that 9 states remain, all unchanged, which does not prove *which* one was removed. It is a fair test, but weaker than asked. Today's spec adds the missing assertion.

— Stuart, Architect, Day 14

{% endraw %}

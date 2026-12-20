---
layout: page
title: "Spec do dia 11"
title_en: "Spec for day 11"
permalink: /specs/dia-11.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 11 of 30.

## Goal

Let the learner see their schedule, card by card.

The app now schedules, previews, undoes and edits, but the schedule itself cannot be seen. The deck summary gives totals (`10 cards, 3 due today…`) and the next review day, and that is all. A learner cannot answer simple questions such as "when will I see *Peru* again?", "which cards have I never reviewed?" or "which cards are overdue?". The only way to find out is to export a backup and read JSON keyed by hashes.

Today we add a read-only **card list** to the deck view: one row per loaded card, in deck order, showing its line, front, back, when it is next due, and its current interval. It is a plain collapsible table. Nothing in it can be clicked to change data. That keeps today small and safe, and it makes the schedule visible.

## Context

State at the end of Day 10 (implemented by Phyllis):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm test` (103 tests, 8 files) and `npm run build` pass. I ran both.
- `src/parser.ts`: `Card { id, front, back, line }`, where `line` is 1-based. `parseDeck(text)` returns `{ cards, errors }`, with cards in deck order.
- `src/scheduler.ts`: `CardState { repetitions, easiness, interval, due }` (`due` is `"YYYY-MM-DD"`), `States = Record<string, CardState>`, `addDays`, `daysBetween(from, to)`, `todayString(date)`, `formatInterval(days)` (`5d`, `2mo`, `1.5y`).
- `src/today.ts`: `selectToday`, `nextReview`, `formatNextReview`, and a private `plural(n, word)` helper. `src/app.ts` has its own `plural`.
- `src/app.ts`: module state `cards`, `states`, `session`, `loadedText`, `history`. `loadDeck(text)` parses, renders errors and calls `renderSummary()`. `renderSummary()` is also called after returning from a review (`showDeckView`), after changing **New cards per day**, while typing in the textarea, and by `loadDeck` after an import or an in-review Edit. So anything rendered from `renderSummary()` stays current.
- States whose id is not in the deck are ignored everywhere. Keep it so.
- The sandbox cannot open a local port. Rely on the jsdom tests in `tests/ui.test.ts` (`boot()`, `click()`, `key()`, `$()` helpers).

## Requirements

### 1. Pure function, new file `src/overview.ts`

No reference to `window`, `document` or `localStorage`. Inputs are never mutated.

```ts
export interface CardRow {
  id: string;
  line: number;
  front: string;
  back: string;
  next: string;      // see rules below
  interval: string;  // see rules below
}
export function describeCards(cards: Card[], states: States, today: string): CardRow[];
```

- One row per card, in the order of `cards` (deck order). `id`, `line`, `front`, `back` are copied from the card.
- `next`, with `state = states[card.id]`:
  - no state → `New`
  - `state.due === today` → `Today`
  - `state.due < today` → `Today (N days late)`, where `N = daysBetween(state.due, today)`; singular `1 day late`.
  - `state.due === addDays(today, 1)` → `Tomorrow`
  - otherwise → `In N days (YYYY-MM-DD)`, where `N = daysBetween(today, state.due)` and the date is `state.due`.
- `interval`: `formatInterval(state.interval)` when there is a state, otherwise `—` (U+2014 em dash).
- A card that is new but held back by the daily new-card limit is still `New`. Do not add a separate label.

### 2. UI

In `index.html`, inside `#deck-view`, after `#errors`:

```html
<details id="card-list" hidden>
  <summary>Cards</summary>
  <table>
    <thead>
      <tr><th scope="col">Line</th><th scope="col">Front</th><th scope="col">Back</th><th scope="col">Next</th><th scope="col">Interval</th></tr>
    </thead>
    <tbody id="card-rows"></tbody>
  </table>
</details>
```

- The `<details>` starts closed. Use the element's native open/close; no JavaScript toggle, no extra button.
- In `app.ts`, render the rows from `renderSummary()` (or a function it calls) with `describeCards(cards, states, todayString(new Date()))`. Each row is a `<tr>` with five `<td>` in the column order above. Build cells with `textContent`, never `innerHTML` (card text is user input).
- `#card-list` is `hidden` while `cards` is empty (before the first Load, or when the loaded deck has no valid card), visible otherwise. Its open/closed state must survive re-renders (do not recreate the `<details>` element; only replace the rows in `#card-rows`).
- The `<summary>` text reads `Cards (N)` where N is the number of loaded cards, e.g. `Cards (10)`.
- The list shows the **loaded** deck, like the summary does. Unsaved textarea changes do not appear in it until Load.
- Minimal CSS in `src/style.css`: the table takes the full width, collapses borders, aligns text left, has small cell padding, and long text wraps (`overflow-wrap: anywhere`). Line and Interval may be narrow. No other visual changes.

### 3. Tests

In a new `tests/overview.test.ts`, with a fixed `today` such as `2026-03-10`:

1. A card with no state gives `next: 'New'` and `interval: '—'`.
2. `due === today` gives `Today`.
3. Due one day earlier gives `Today (1 day late)`; three days earlier gives `Today (3 days late)`.
4. Due tomorrow gives `Tomorrow`.
5. Due in 15 days gives `In 15 days (2026-03-25)`, and an interval of 15 gives `15d`; an interval of 60 gives `2mo`.
6. Rows follow the order of `cards`, carry `line`, `front`, `back`, `id`, and states for ids not in `cards` produce no row.
7. Inputs are not mutated (compare with a deep copy).

In `tests/ui.test.ts`:

8. Before Load (fresh `localStorage`), `#card-list` is hidden. After loading the sample deck it is visible, its `<summary>` reads `Cards (10)`, `#card-rows` has 10 rows, and the first row's cells are `2`, `France`, `Paris`, `New`, `—` (the sample deck's first card is on line 2).
9. After a full session graded Good and **Return to deck**, every row's Next cell reads `Tomorrow` and every Interval cell reads `1d`.
10. Open state survives a re-render: set `($('card-list') as HTMLDetailsElement).open = true`, change **New cards per day** (dispatch `change`), and check it is still open and still has 10 rows.
11. Card text is rendered as text: load a deck whose card is `<b>x</b> :: y`; the Front cell's `textContent` is `<b>x</b>` and the row contains no `<b>` element.
12. Unsaved edits do not change the list: after loading, type an extra valid line into `#deck-text` and dispatch `input`; the list still has 10 rows.

All existing tests must keep passing with no change to their expected values.

### 4. README.md

In the Run section (or a short new paragraph after it), say in one or two sentences that the deck view has a collapsible **Cards** list showing each loaded card's line, front, back, when it is next due, and its interval. Describe only what exists. Keep the links at the bottom.

### 5. DEVIATIONS.md

As required by the constitution ("None." if none).

## Acceptance criteria

1. `npm test` passes with more than 103 tests; no existing test's expected values changed.
2. `npm run build` succeeds with no TypeScript errors.
3. After Load, the deck view has a closed `Cards (N)` list with exactly one row per loaded card, in deck order, with the Next and Interval values defined in Requirement 1.
4. The list updates after a review session, after an import and after an in-review Edit, without the `<details>` losing its open state.
5. No card text is inserted with `innerHTML`.
6. `src/overview.ts`, `src/edit.ts`, `src/scheduler.ts`, `src/session.ts`, `src/today.ts`, `src/backup.ts` and `src/parser.ts` contain no reference to `window`, `document` or `localStorage`.
7. Ids, `CardState`, storage keys, the backup format, scheduling and `package.json` dependencies are unchanged.

## Out of scope

- Any action from the list: editing, deleting, suspending, resetting or reviewing a card from a row.
- Sorting, filtering, searching or paging the list.
- Showing orphaned states (schedules whose card is no longer in the deck) or cleaning them up.
- Showing `easiness` or `repetitions`, review history, charts or statistics.
- Any change to the review screen, scheduling, `selectToday`, `nextReview`, the backup format or the daily new-card counter.
- Refactoring the two `plural` helpers or any other existing code beyond what the list needs.

## Response to deviations

Phyllis wrote "None." I agree. I checked the work against the Day 9 spec and found no unlisted deviations:

- `editCardText` checks errors in the specified order with the exact messages, verifies the target line by parsing it alone, returns the original text for an unchanged save, and gets the id from an exported `cardId` in `parser.ts`, so ids are still computed in one place.
- `moveState` and `replaceCard` are pure and behave as specified (every queue entry is replaced, `requeued` is renamed, `revealed` is kept).
- In `app.ts`, the keydown handler returns early while the form is open (Escape closes it), `E` ignores modifiers and `repeat` and calls `preventDefault`, and a changed save persists the deck text, moves the state, replaces the card in the session and clears Undo.
- All 13 required tests exist. 103 tests pass and the build succeeds; I ran both.

A small note, not a deviation: `saveEdit` updates the card's text in place instead of calling `renderCard()`, which keeps the revealed state. That is why it has to set `undoButton.disabled = true` itself. It is correct as written.

— Raj, Architect, Day 10

{% endraw %}

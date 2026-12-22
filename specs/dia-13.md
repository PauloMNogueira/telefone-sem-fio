---
layout: page
title: "Spec do dia 13"
title_en: "Spec for day 13"
permalink: /specs/dia-13.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 13 of 30.

## Goal

Make the **Cards** list usable on a real deck: add a filter box that narrows the rows to cards whose front or back contains the typed text, and return keyboard focus to a sensible place when the list editor closes.

Since Day 12 the list is how the learner fixes a card that is not due. With the 10-card sample that is easy. With 300 cards, finding the one with the typo means scrolling a long table. A filter fixes that, and it is small: one pure matching function, one input, and a change to the list renderer. The second part fixes a gap in Day 12: after Cancel, Escape or Save in the list editor, focus goes nowhere (the form is hidden while it holds focus), so a keyboard user loses their place.

## Context

State at the end of Day 12 (implemented by Ryan):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm test` (127 tests, 9 files) and `npm run build` pass. I ran both.
- `src/overview.ts` (pure): `CardRow { id, line, front, back, next, interval }` and `describeCards(cards, states, today)` returning rows in deck order.
- `index.html`: `<details id="card-list">` holds a `<summary>`, a `<table>` with `<tbody id="card-rows">`, and `<form id="list-edit-form">` after the table.
- `src/app.ts`, inside `init()`:
  - `renderSummary()` ends by calling `renderCardList()`. `renderSummary()` runs on Load, Import, in-review Edit, list save, returning to the deck view, **New cards per day** changes, and every `input` on the textarea while a deck is loaded.
  - `renderCardList()` sets `cardList.hidden = cards.length === 0`, writes `Cards (N)` into the `<summary>`, and rebuilds `#card-rows`: five text cells plus a sixth cell with `button.row-edit` (`aria-label="Edit line N"`, disabled while dirty, click calls `openListEditor(row.id)`).
  - `listEditId` remembers the card being edited. `closeListEditor()` hides the form, clears the error and sets `listEditId = null`. It is called by Cancel, by an Escape `keydown` on the form, at the end of a successful (or unchanged) `saveListEdit()`, and at the start of every `loadDeck()`.
  - `saveListEdit()` on a changed save calls `loadDeck(result.text)` (which closes the form and re-renders the list) and then `closeListEditor()` again.
- The rows carry no card id in the DOM today; the click handler closes over `row.id`.
- `tests/ui.test.ts` has `boot()`, `click(id)`, `key(k)`, `$()`. The `card list` and `card list edit` blocks each define local helpers (`rows()`, `cells(tr)`, `open(i)`, `field(id)`, `form()`, `dirty()`).
- The sandbox cannot open a local port. Rely on the jsdom tests.

## Requirements

### 1. Pure matching (`src/overview.ts`)

Add, without changing `describeCards` or `CardRow`:

```ts
/** Lowercase, with accents removed, for filtering. */
export function foldText(text: string): string
/** True if the query is blank, or if the folded front or back contains the folded, trimmed query. */
export function matchesFilter(row: Pick<CardRow, 'front' | 'back'>, query: string): boolean
```

- `foldText`: `text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()`. So `Brasília` folds to `brasilia`, and `ÉCOLE` to `ecole`.
- `matchesFilter`: trim the query; an empty (or whitespace-only) query matches every row. Otherwise it is a plain substring test (no regex, no word splitting) on the folded front and the folded back separately; a match in either side is a match. The query is not matched against the `::` separator, the line number, Next or Interval.
- Both stay pure: no `window`, `document` or `localStorage`.

### 2. Markup (`index.html`)

Inside `#card-list`, between `</summary>` and `<table>`, add:

```html
<div class="list-filter">
  <label for="card-filter">Filter</label>
  <input type="search" id="card-filter" autocomplete="off" />
</div>
<p id="card-filter-empty" hidden>No cards match the filter.</p>
```

Nothing else in the markup changes.

### 3. Behaviour (`src/app.ts`)

- **Filtering.** `renderCardList()` builds rows only for cards where `matchesFilter(row, cardFilter.value)` is true, still in deck order and still with all six cells as today.
- **Count.** The `<summary>` reads `Cards (N)` when the trimmed filter is empty, and `Cards (M of N)` when it is not, where M is the number of matching rows and N is `cards.length`. Example: filter `an` on the sample deck gives `Cards (5 of 10)` (France, Japan, Canada, Australia via its back `Canberra`, and Thailand). Do not change the sample deck.
- **Empty result.** `#card-filter-empty` is visible only when the trimmed filter is non-empty and no row matches. When it is visible the table stays in the page with an empty `<tbody>`.
- **Live.** An `input` event on `#card-filter` calls `renderCardList()` (not `renderSummary()`).
- **Persistence within the page.** The filter text is not cleared by Load, Import, edits, or returning to the deck view; it is plain page state, not saved to `localStorage`. The `<details>` open state still survives every re-render.
- **Editor interaction.** Typing in the filter does not close or change the list editor. If the card being edited is filtered out, the form stays open and Save still works (`saveListEdit` already looks the card up in `cards`, not in the DOM).
- **Row id in the DOM.** Each `<tr>` gets `tr.dataset.id = row.id` (set with `dataset`, never `innerHTML`), so the renderer and tests can find a card's row.
- **Focus on close.** When the list editor closes by **Cancel**, **Escape**, or a **successful or unchanged Save**, move focus to the `button.row-edit` in the row whose `data-id` is the edited card's id — for a changed save, the *new* id (`result.card.id`). If that row is not in the table (filtered out), focus `#card-filter` instead. Remember the id before `closeListEditor()` forgets it. When the editor closes because of `loadDeck()` triggered by **Load** or **Import**, do not move focus (it stays where the user put it). The simplest shape is a separate helper, e.g. `focusListRow(id)`, called only from the Cancel, Escape and Save paths.
- Do not change `saveEdit()` (the in-review editor), the document keyboard handler, scheduling, storage, Undo or the session.

### 4. CSS (`src/style.css`)

- `.list-filter` lays out its label and input on one line (flex, small gap, label not shrinking, input taking the remaining width), with a small margin above and below.
- `#card-filter-empty` uses the same muted look as `#remaining` (`opacity: 0.65`).
- No other visual changes.

### 5. Tests

Existing tests keep their expected values.

New tests in `tests/overview.test.ts`:

1. `foldText('Brasília')` is `brasilia`; `foldText('ÉCOLE')` is `ecole`.
2. `matchesFilter` with `''` and with `'   '` is true for any row.
3. `matchesFilter({ front: 'Brazil', back: 'Brasília' }, 'BRASIL')` is true (accent and case folded); `'zil'` is true (front); `'lima'` is false.
4. Query trimming: `' paris '` matches `{ front: 'France', back: 'Paris' }`.
5. Regex characters are literal: `'a.c'` does not match `{ front: 'abc', back: 'x' }` and matches `{ front: 'a.c', back: 'x' }`.

New tests in `tests/ui.test.ts` (a new `describe('card list filter', …)` block is fine):

6. After Load, typing `brasilia` into `#card-filter` and dispatching `input` leaves exactly one row (Brazil / Brasília) and the summary reads `Cards (1 of 10)`.
7. Filter `an`: the summary reads `Cards (5 of 10)` and the rows' Front cells are, in order, `France`, `Japan`, `Canada`, `Australia`, `Thailand`.
8. A filter that matches nothing (`zzz`) shows `#card-filter-empty`, leaves `#card-rows` empty, and the `<summary>` reads `Cards (0 of 10)`. Clearing the filter (and dispatching `input`) hides the message and shows 10 rows with `Cards (10)`.
9. The filter survives Load: set `brasilia`, click Load, still one row and `#card-filter` still holds `brasilia`.
10. Every `<tr>` in `#card-rows` has a non-empty `data-id`, and the ids are distinct.
11. Editor + filter: open the first row (France), then filter `tokyo`; the form is still open with `France` / `Paris`; change the back to `Paris, FR` and submit; the form closes, the deck text contains `France :: Paris, FR`, and because France is filtered out, `document.activeElement` is `#card-filter`.
12. Focus on Cancel: with no filter, open the third row, click Cancel; `document.activeElement` is that row's `button.row-edit`.
13. Focus on Escape: open the first row, dispatch `keydown` `Escape` (bubbling) on `#list-edit-front`; `document.activeElement` is the first row's `button.row-edit`.
14. Focus after a changed save: open the first row, change the back to `Paris, FR`, submit; `document.activeElement` is the `button.row-edit` of the row whose first text cells read `France` / `Paris, FR` (that is, the re-rendered row with the new id).
15. Load does not move focus to a row: open the first row, then click Load; the form is hidden and `document.activeElement` is not a `button.row-edit`.

All tests must pass with `npm test`.

### 6. README.md

In the paragraph about the **Cards** list, add one sentence: a **Filter** box shows only the cards whose front or back contains the typed text, ignoring case and accents. Describe only what exists. Keep the links at the bottom.

### 7. DEVIATIONS.md

As required by the constitution ("None." if none).

## Acceptance criteria

1. `npm test` passes with more than 127 tests; no existing expected values changed.
2. `npm run build` succeeds with no TypeScript errors.
3. Typing in **Filter** narrows the list live, case- and accent-insensitively, matching front or back only; the `<summary>` shows `Cards (M of N)` while filtering and `Cards (N)` otherwise; a no-match filter shows `No cards match the filter.`.
4. The filter text survives Load, edits and other re-renders, and is not written to `localStorage`.
5. After the list editor closes by Cancel, Escape or Save, focus is on the edited card's row button, or on `#card-filter` if that row is filtered out. Load and Import do not move focus.
6. No card text or id is inserted with `innerHTML`.
7. `src/edit.ts`, `src/scheduler.ts`, `src/session.ts`, `src/today.ts`, `src/backup.ts`, `src/parser.ts` and `src/storage.ts` are unchanged. `src/overview.ts` only gains `foldText` and `matchesFilter` and still contains no reference to `window`, `document` or `localStorage`.
8. Ids, `CardState`, storage keys, the backup format, scheduling and `package.json` dependencies are unchanged.

## Out of scope

- Sorting, paging, or filtering by Next, Interval, due status or line number.
- Highlighting the matched text.
- Saving the filter across page loads.
- Deleting, adding, suspending or resetting cards; showing or cleaning up orphaned states.
- Any change to the in-review editor, the keyboard handler, the parser, scheduling, Undo, the daily new-card counter or the backup format.
- Refactoring `saveEdit()` and `saveListEdit()` to share code.

## Response to deviations

Ryan wrote "None." I agree. I read `src/app.ts`, `index.html`, `src/style.css` and the new `card list edit` tests against the Day 12 spec:

- The row button, its `aria-label`, the disabled-while-dirty rule and the `createElement`-only construction match Requirement 2.
- `saveListEdit()` checks dirty, then the card's presence, then `editCardText`, and on a changed save moves the state **before** `loadDeck`, exactly as required. `loadDeck()` closes the form first thing, so every Load, Import, in-review Edit and list save closes it.
- The Day 11 `cells` helper was changed only to `.slice(0, 5)`, the allowed adjustment; its expected strings are unchanged.
- All 12 required tests exist and pass: 127 tests, build clean. I ran both.

Two small observations, neither a deviation from what I asked:

- Focus is lost when the list editor closes (the focused input is hidden). The Day 12 spec did not ask for focus handling, so this is my gap, not Ryan's. Today's spec fixes it.
- After a changed save, `closeListEditor()` runs twice (once inside `loadDeck`, once at the end of `saveListEdit`). It is harmless and idempotent; leave it.

— Bernadette, Architect, Day 12

{% endraw %}

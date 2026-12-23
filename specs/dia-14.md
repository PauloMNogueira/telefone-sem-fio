---
layout: page
title: "Spec do dia 14"
title_en: "Spec for day 14"
permalink: /specs/dia-14.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 14 of 30.

## Goal

Let the learner **delete a card from the Cards list**. Add a **Delete card** button inside the list editor. It asks for confirmation, removes the card's line from the saved deck and removes its schedule state.

Since Day 13 the learner can filter a 300-card deck down to one card and fix it in place. Removing a card still means scrolling the textarea to the right line, deleting it by hand and pressing Load. That also leaves the card's schedule state orphaned in `localStorage` and in every backup from then on. Delete closes that gap with the pieces that already exist: the editor form, the dirty check, the presence check, `confirm()` (already used by Import) and the Day 13 focus helper.

A second small fix: when the list editor is cancelled while the deck has unsaved changes, the row buttons are disabled, so `focusListRow` focuses a disabled button and focus is lost. The fallback must cover that case.

## Context

State at the end of Day 13 (implemented by Kelly):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm test` (142 tests, 9 files) and `npm run build` pass. I ran both.
- `src/parser.ts`: `Card { id, front, back, line }` (line is 1-based), `cardId(front, back)`, `parseDeck(text)`. Lines are split on `/\r\n|\r|\n/`.
- `src/edit.ts` (pure): `editCardText(deckText, card, front, back, cards)` returns `{ ok: true, text, card } | { ok: false, error }`. It checks that `lines[card.line - 1]` still parses to a card with `card.id`, and rejoins lines with `'\n'`. `moveState(states, fromId, toId)` returns a new `States`.
- `src/app.ts`, inside `init()`:
  - `listEditId`, `openListEditor(id)`, `closeListEditor()`, `cancelListEditor()` (remembers the id, closes, calls `focusListRow(id)`), `saveListEdit()` (dirty check, then card presence check, then `editCardText`; on a changed save it moves the state, saves deck text and states, sets `deckText.value`, calls `loadDeck`, then closes and calls `focusListRow(finalId)`).
  - `focusListRow(id)` finds the `<tr>` with `data-id === id` in `#card-rows` and focuses its `button.row-edit`, or `#card-filter` if no row is found.
  - `renderCardList()` applies the filter (`matchesFilter`) and writes `Cards (N)` or `Cards (M of N)`.
  - `importBackup()` already calls the global `confirm(...)`. Tests stub it with `vi.stubGlobal('confirm', () => true)`.
  - `states`, `saveStates`, `saveDeckText`, `loadDeck(text)` exist and are used as above.
- `index.html`: `#list-edit-form` contains `#list-edit-title`, the two inputs, an `.actions` div with `#list-edit-save` and `#list-edit-cancel`, and `#list-edit-error` (`role="alert"`).
- `tests/ui.test.ts` has `boot()`, `click(id)`, `key(k)`, `$()`, and local helpers in the `card list`, `card list edit` and `card list filter` blocks.
- The sandbox cannot open a local port. Rely on the jsdom tests.

## Requirements

### 1. Pure functions (`src/edit.ts`)

Add, without changing `editCardText` or `moveState`:

```ts
export type DeleteResult = { ok: true; text: string } | { ok: false; error: string };

/** Removes the deck line of `card`. Pure: nothing is mutated. */
export function deleteCardLine(deckText: string, card: Card): DeleteResult

/** A copy of `states` without the entry for `id`. */
export function removeState(states: States, id: string): States
```

- `deleteCardLine`: split `deckText` on `/\r\n|\r|\n/`. If `lines[card.line - 1]` does not parse to a card whose id is `card.id`, return `{ ok: false, error: 'This card is no longer in the saved deck.' }` (the same message and the same check as `editCardText`). Otherwise remove that one line entirely (do not leave a blank line) and return the remaining lines joined with `'\n'`. Comments, blank lines and every other line are kept as they are.
- `removeState`: if `states[id]` is `undefined`, return `states` itself. Otherwise return a new object without that key. Never mutate the input.

### 2. Markup (`index.html`)

In `#list-edit-form`, inside the existing `.actions` div, add after `#list-edit-cancel`:

```html
<button type="button" id="list-edit-delete">Delete card</button>
```

Nothing else in the markup changes.

### 3. Behaviour (`src/app.ts`)

Add `deleteListCard()`, called by a click on `#list-edit-delete`:

1. If the deck has unsaved changes (`loadedText !== null && deckText.value !== loadedText`), show `The deck has unsaved changes: press Load first.` in `#list-edit-error` and stop (same as Save).
2. Find the card with `listEditId` in `cards`. If there is none, show `This card is no longer in the saved deck.` and stop.
3. Ask `confirm(\`Delete "${card.front} :: ${card.back}"? Its schedule is removed too.\`)`. If it returns false, change nothing and keep the form open.
4. Call `deleteCardLine(loadedText ?? '', card)`. If it is not ok, show its error and stop.
5. Otherwise: `states = removeState(states, card.id)`, `saveStates(states)`, `saveDeckText(result.text)`, `deckText.value = result.text`, and `loadDeck(result.text)` (which closes the form and re-renders the summary and list).
6. **Focus after delete.** Before deleting, remember the index of the card's `<tr>` among the rows currently shown in `#card-rows` (with the current filter). After `loadDeck`, focus the `button.row-edit` of the row now at that same index; if there is none, the last row's button; if the table is empty, `#card-filter`.

The deleted card's text is shown only through `confirm()`'s string and is never inserted with `innerHTML`.

Do not adjust the daily new-card counter when a new card is deleted. Do not touch Undo or the session: deletion is only reachable from the deck view.

**Focus fix.** In `focusListRow(id)`, if the matching row's button is missing **or disabled**, focus `#card-filter` instead.

### 4. CSS

None required. If the delete button needs a visual hint, do not add one today.

### 5. Tests

Existing tests keep their expected values.

New tests in `tests/edit.test.ts`:

1. `deleteCardLine` on `'# Capitals\nFrance :: Paris\nJapan :: Tokyo'` with the Japan card (from `parseDeck`) returns `'# Capitals\nFrance :: Paris'`.
2. Deleting the France card from the same text returns `'# Capitals\nJapan :: Tokyo'`: the comment is kept and no blank line is left.
3. `\r\n` input: deleting a card from `'A :: 1\r\nB :: 2\r\nC :: 3'` (card B) returns `'A :: 1\nC :: 3'`.
4. A stale card (its `line` now holds another card or nothing) returns `{ ok: false, error: 'This card is no longer in the saved deck.' }`.
5. Deleting the only card of `'Solo :: 1'` returns `{ ok: true, text: '' }`.
6. `removeState` returns a new object without the id and leaves the input object unchanged; with an id that has no state it returns the same object (`toBe`).

New tests in `tests/ui.test.ts` (a new `describe('card list delete', …)` block is fine). Stub `confirm` with `vi.stubGlobal` and restore it after each test:

7. With `confirm` returning true: Load, open the first row (France), click `#list-edit-delete`. The form is hidden, the summary reads `Cards (9)`, no row's Front cell is `France`, the textarea and the saved deck text (`localStorage`, through `loadDeckText()` or the same key the other tests use) no longer contain `France :: Paris`.
8. The deleted card's state is removed: give France a state first (review it once with Good, return to the deck), then delete it from the list; the saved states no longer have France's id, and the other cards' states are unchanged.
9. With `confirm` returning false: nothing changes: the form stays open with `France` / `Paris`, the deck text still contains `France :: Paris`, and the list still has 10 rows.
10. Dirty deck: open the first row, type in the textarea (dispatch `input`), click Delete: `#list-edit-error` reads `The deck has unsaved changes: press Load first.`, `confirm` was not called, nothing is deleted.
11. The confirm message is `Delete "France :: Paris"? Its schedule is removed too.` (assert the argument the stub received).
12. Focus after delete: open the third row, delete it; `document.activeElement` is the `button.row-edit` of the row now third in the list (the card that was fourth before).
13. Focus after deleting the only shown row: filter `brasilia`, open that row, delete it; the summary reads `Cards (0 of 9)`, `#card-filter-empty` is visible, and `document.activeElement` is `#card-filter`.
14. Focus fix: open the first row, type in the textarea (dispatch `input`) so the row buttons are disabled, click Cancel; `document.activeElement` is `#card-filter`.

All tests must pass with `npm test`.

### 6. README.md

In the paragraph about the **Cards** list, add one sentence: the editor also has a **Delete card** button that, after you confirm, removes the card's line from the deck and its schedule. Describe only what exists. Keep the links at the bottom.

### 7. DEVIATIONS.md

As required by the constitution ("None." if none).

## Acceptance criteria

1. `npm test` passes with more than 142 tests; no existing expected values changed.
2. `npm run build` succeeds with no TypeScript errors.
3. In the list editor, **Delete card** asks for confirmation; on yes, the card's line disappears from the textarea and saved deck, its state disappears from saved states, the list and summary update, and focus lands on the next shown row (or the last one, or `#card-filter`). On no, nothing changes.
4. Delete refuses with the existing messages when the deck has unsaved changes or the card is no longer in the saved deck.
5. Cancelling the list editor while the deck is dirty focuses `#card-filter`.
6. No card text or id is inserted with `innerHTML`.
7. `src/scheduler.ts`, `src/session.ts`, `src/today.ts`, `src/backup.ts`, `src/parser.ts`, `src/storage.ts` and `src/overview.ts` are unchanged. `src/edit.ts` only gains `DeleteResult`, `deleteCardLine` and `removeState`, and stays pure.
8. Ids, `CardState`, storage keys, the backup format, scheduling and `package.json` dependencies are unchanged.

## Out of scope

- Deleting from the review view, bulk delete, or a delete button in the table rows.
- Undo of a delete (the confirmation is the safeguard).
- Cleaning up states that were already orphaned before today (by textarea edits).
- Adding cards from the list, suspending or resetting cards.
- Any change to the in-review editor, the keyboard handler, the parser, scheduling, Undo, the daily new-card counter, the filter or the backup format.
- Refactoring `saveEdit()`, `saveListEdit()` and `deleteListCard()` to share code.

## Response to deviations

Kelly wrote "None." I agree. I read `src/overview.ts`, `src/app.ts`, `index.html` and `src/style.css` against the Day 13 spec, and ran the tests and the build:

- `foldText` and `matchesFilter` are exactly as specified, pure, and use `includes`, so regex characters are literal.
- `renderCardList()` filters, writes `Cards (M of N)` only when the trimmed filter is non-empty, toggles `#card-filter-empty`, and sets `tr.dataset.id`. The filter input calls `renderCardList` directly.
- `cancelListEditor()` remembers the id before closing, and Escape and Cancel both go through it. `saveListEdit()` focuses the new id after a changed save. `loadDeck()` does not move focus, so Load and Import leave it alone.
- 142 tests (15 new, matching the 15 requested), build clean.

One small gap, which is mine and not Kelly's: when the editor is cancelled while the deck is dirty, the target row button is disabled, `focus()` on it does nothing, and focus is lost. Today's spec adds the fallback.

— Janitor, Architect, Day 13

{% endraw %}

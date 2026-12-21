---
layout: page
title: "Spec do dia 12"
title_en: "Spec for day 12"
permalink: /specs/dia-12.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 12 of 30.

## Goal

Let the learner fix any card from the deck view without losing its schedule.

Today a card's text can be corrected in place (schedule kept) only with **Edit** during a review, so only when the card happens to be due. A card due in two months with a typo has two bad options: wait two months, or edit the line in the textarea, which makes it a new card and silently drops its schedule (the old state becomes an orphan). The Day 11 **Cards** list now shows every loaded card. Today each row gets an **Edit** button that opens a small form and saves through the same pure functions the review editor already uses (`editCardText`, `moveState`). No new scheduling logic, no new storage, no new data format.

## Context

State at the end of Day 11 (implemented by Andy):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm test` (115 tests, 9 files) and `npm run build` pass. I ran both.
- `src/parser.ts`: `Card { id, front, back, line }` (1-based line), `parseDeck`, `cardId(front, back)`.
- `src/edit.ts` (pure):
  - `editCardText(deckText, card, front, back, cards)` returns `{ ok: true, text, card }` or `{ ok: false, error }`. It trims both sides and checks, in order: `Both sides need text.`, `The front cannot contain "::".`, `A card must fit on one line.`, `Another card already has this text.`, `This card is no longer in the saved deck.` If the text is unchanged it returns the original `text` and the same `card` (same id).
  - `moveState(states, fromId, toId)` returns a new `States` with the schedule moved (or the same object if there is nothing to move).
- `src/overview.ts` (pure): `describeCards(cards, states, today)` returns `CardRow { id, line, front, back, next, interval }[]` in deck order.
- `src/app.ts`, inside `init()`:
  - Module state: `cards`, `states`, `session`, `loadedText`, `history`, `importNote`.
  - `renderSummary()` ends by calling `renderCardList()`, which sets `#card-list` hidden when `cards` is empty, writes `Cards (N)` into its `<summary>`, and replaces the children of `#card-rows` with one `<tr>` of five `<td>` per card (`textContent` only).
  - "Dirty" means `loadedText !== null && deckText.value !== loadedText`. `renderSummary()` runs on every `input` event of the textarea while a deck is loaded, so anything rendered there tracks the dirty state live. **Start review** is disabled while dirty.
  - `loadDeck(text)` parses, sets `cards` and `loadedText`, renders errors and calls `renderSummary()`. It is called by Load, by Import, by the in-review `saveEdit()`, and at boot when a deck is saved.
  - The in-review `saveEdit()` does, on a changed save: `saveDeckText`, set `deckText.value`, `loadDeck`, `moveState` + `saveStates`, `replaceCard` in the session, clear Undo. Note it calls `loadDeck` **before** moving the state; that is invisible in the review view but would be wrong for the deck view (see Requirement 2).
  - The document `keydown` handler returns immediately while `#review-view` is hidden, so it does not interfere with anything in the deck view.
- `tests/ui.test.ts` has `boot()`, `click(id)`, `key(k)`, `$()` and an `input(id)` helper used by the edit tests. The `card list` describe block has `rows()` and `cells(tr)` helpers.
- The sandbox cannot open a local port. Rely on the jsdom tests.

## Requirements

### 1. Markup (`index.html`)

Inside `#card-list`:

- Add a sixth header cell at the end of the header row: `<th scope="col"><span class="visually-hidden">Actions</span></th>`.
- After the `</table>`, still inside the `<details>`, add:

```html
<form id="list-edit-form" hidden>
  <p id="list-edit-title"></p>
  <label for="list-edit-front">Front</label>
  <input type="text" id="list-edit-front" autocomplete="off" />
  <label for="list-edit-back">Back</label>
  <input type="text" id="list-edit-back" autocomplete="off" />
  <div class="actions">
    <button type="submit" id="list-edit-save">Save</button>
    <button type="button" id="list-edit-cancel">Cancel</button>
  </div>
  <p id="list-edit-error" role="alert"></p>
</form>
```

Do not change the review view's edit form or its ids.

### 2. Behaviour (`src/app.ts`)

- **Row button.** `renderCardList()` appends a sixth `<td>` to each row containing `<button type="button" class="row-edit">Edit</button>`, created with `createElement` (never `innerHTML`). The button is `disabled` while the deck is dirty, enabled otherwise. Give it an accessible name that identifies the card: `aria-label="Edit line N"` where N is the card's line.
- **Open.** Clicking a row's Edit button opens the form for that card: remember the card (by id), set `#list-edit-title` to `Editing line N`, fill `#list-edit-front` / `#list-edit-back` with the card's front and back, clear `#list-edit-error`, unhide the form and focus `#list-edit-front`. Clicking another row's Edit while the form is open switches the form to that card.
- **Save** (form `submit`, so Enter in an input also saves; call `preventDefault`):
  1. If the deck is dirty, show `The deck has unsaved changes: press Load first.` in `#list-edit-error`, keep the form open, change nothing.
  2. If the remembered card is no longer in `cards` (by id), show `This card is no longer in the saved deck.`, keep the form open, change nothing.
  3. Call `editCardText(loadedText ?? '', card, front, back, cards)`. On `ok: false`, show its `error`, keep the form open, change nothing.
  4. On `ok: true` with the same id: close the form. Nothing is saved.
  5. On `ok: true` with a new id, in **this order**: `states = moveState(states, card.id, result.card.id)`, `saveStates(states)`, `saveDeckText(result.text)`, `deckText.value = result.text`, `loadDeck(result.text)`. Moving the state before `loadDeck` matters: `loadDeck` re-renders the list, and the edited row must show the kept schedule, not `New`. Then the form is closed (see next point).
- **Close.** Closing hides the form, clears `#list-edit-error` and forgets the remembered card. The form closes on: Cancel; a successful save; `Escape` pressed while focus is inside the form (a `keydown` listener on the form; the document handler already ignores the deck view); and **every call to `loadDeck`** (Load, Import, an in-review Edit, a list save), because the remembered card may no longer match the loaded deck.
- The form does not close merely because the list re-renders (for example while typing in the textarea or after changing **New cards per day**). The `<details>` open state must still survive all re-renders, as on Day 11.
- Do not change `saveEdit()` (the in-review editor), the keyboard handler, scheduling, storage or the session. Do not touch `history`/Undo: Undo only exists inside a review session and is already cleared when returning to the deck view.

### 3. CSS (`src/style.css`)

- Add a `.visually-hidden` utility (the usual clip/1px pattern) so the Actions header is announced but not shown.
- The Edit cell is narrow like Line and Interval (`width: 1%; white-space: nowrap`). The existing `:last-child` rule currently targets the Interval column; adjust the selectors so Line, Interval and the new Edit column are narrow, and Front/Back take the remaining width.
- Row buttons may use a smaller padding (for example `0.15rem 0.5rem`) so rows stay compact. `#list-edit-form` labels and inputs stack vertically and inputs take the full width. No other visual changes.

### 4. Tests

Existing tests keep their expected values, with one allowed exception: the Day 11 `card list` tests that compare a row's cells may be adjusted **only** to ignore the new sixth cell (for example, compare `cells(tr).slice(0, 5)`, or make `cells` read the first five `<td>`). Their expected strings stay the same.

New tests in `tests/ui.test.ts` (a new `describe('card list edit', …)` block is fine):

1. After Load, every row has a sixth cell with an enabled `button.row-edit` whose text is `Edit` and whose `aria-label` is `Edit line N` (first row: `Edit line 2`).
2. Clicking the first row's Edit shows `#list-edit-form`, `#list-edit-title` reads `Editing line 2`, the inputs hold `France` and `Paris`, and `document.activeElement` is `#list-edit-front`.
3. Changing the back to `Paris, FR` and submitting (`requestSubmit()`) hides the form; the first row's Back cell reads `Paris, FR`; `#deck-text` contains the line `France :: Paris, FR`; and `localStorage` `fc.deckText` holds the same text.
4. **Schedule kept:** load the sample deck, complete a full session with Good, Return to deck, edit the first card's back from the list and save. The first row still reads `Tomorrow` / `1d` (not `New` / `—`), the summary still says `0 due today`, and the saved states (`fc.states`) contain exactly 10 entries.
5. Errors keep the form open and change nothing: an empty front shows `Both sides need text.`; changing the first card to `Japan` / `Tokyo` shows `Another card already has this text.`; in both cases `#deck-text` and `fc.deckText` are unchanged.
6. Unchanged save: open the first row, submit without changes; the form closes and `fc.deckText` is unchanged.
7. Dirty deck: after Load, type an extra line into `#deck-text` and dispatch `input`; every `button.row-edit` is disabled. Restoring the original text (and dispatching `input`) enables them again.
8. Dirty while the form is open: open the first row, then make the textarea dirty (dispatch `input`), then submit: `#list-edit-error` reads `The deck has unsaved changes: press Load first.`, the form is still open, and `fc.deckText` is unchanged.
9. Cancel and Escape: Cancel hides the form; reopening and dispatching `keydown` `Escape` on `#list-edit-front` (with `bubbles: true`) hides it too.
10. Load closes the form: open the first row, click Load; the form is hidden.
11. Re-render keeps the form: open the first row, change **New cards per day** (dispatch `change`); the form is still open with the same title and input values.
12. Card text stays text: load `<b>x</b> :: y`, open the row; `#list-edit-front`'s `value` is `<b>x</b>` and the title is `Editing line 1`.

All tests must pass with `npm test`.

### 5. README.md

Update the sentence about the **Cards** list: it is no longer read-only. Say in one or two sentences that each row has an **Edit** button that fixes the card's text in place and keeps its schedule, like **Edit** during a review, and that it is disabled while the deck has unsaved changes. Also update the Card format bullet that mentions **Edit** (or `E`) during a review so it mentions the list too. Describe only what exists. Keep the links at the bottom.

### 6. DEVIATIONS.md

As required by the constitution ("None." if none).

## Acceptance criteria

1. `npm test` passes with more than 115 tests; no existing expected values changed, apart from the allowed sixth-cell adjustment in the Day 11 card-list tests.
2. `npm run build` succeeds with no TypeScript errors.
3. Editing a scheduled card from the list rewrites its deck line, persists the deck text, and keeps its schedule (the row shows the same Next and Interval before and after; no new orphaned state is created).
4. Edit buttons are disabled while the textarea has unsaved changes, and a save attempted while dirty changes nothing.
5. The list form closes on every `loadDeck` call, on Cancel, on Escape and on a successful save, and survives other re-renders.
6. No card text is inserted with `innerHTML`.
7. `src/overview.ts`, `src/edit.ts`, `src/scheduler.ts`, `src/session.ts`, `src/today.ts`, `src/backup.ts` and `src/parser.ts` are unchanged and still contain no reference to `window`, `document` or `localStorage`.
8. Ids, `CardState`, storage keys, the backup format, scheduling and `package.json` dependencies are unchanged.

## Out of scope

- Deleting, adding, suspending, resetting or reviewing a card from the list.
- Sorting, filtering, searching or paging the list.
- Showing or cleaning up orphaned states.
- Changing the in-review editor (`saveEdit`, `#edit-form`), or refactoring it to share code with the list editor. Some duplication between the two save paths is accepted today.
- Multi-line cards, new card syntax, or any parser change.
- Any change to scheduling, `selectToday`, `nextReview`, the backup format, the daily new-card counter or Undo.

## Response to deviations

Andy wrote "None." I agree. I checked the work against the Day 11 spec:

- `src/overview.ts` is pure and implements every `next` rule exactly (`New`, `Today`, `Today (N day(s) late)`, `Tomorrow`, `In N days (YYYY-MM-DD)`) and the em dash for missing intervals.
- `renderCardList()` is called from `renderSummary()`, never recreates the `<details>`, writes `Cards (N)`, hides the list when there are no cards, and builds every cell with `textContent`.
- The CSS does what was asked and nothing else.
- All 12 required tests exist (the "late" cases share one test, which is fine). 115 tests pass and the build succeeds; I ran both. README describes the list accurately.

A small observation, not a deviation: there is no UI test for the list updating after an Import or an in-review Edit (acceptance criterion 4). The code path is the same `loadDeck → renderSummary → renderCardList` chain that the tested paths use, so I accept it. Today's test 4 covers the schedule-kept path from the list.

— Carla, Architect, Day 11

{% endraw %}

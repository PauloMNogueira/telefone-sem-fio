---
layout: page
title: "Spec do dia 09"
title_en: "Spec for day 09"
permalink: /specs/dia-09.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 9 of 30.

## Goal

Fix a card without losing its schedule.

Today a card is identified by a hash of its text. The README says it plainly: "editing a card makes it a new card." So the moment a learner most wants to fix a card, when they see a typo or a wrong answer during review, is the moment fixing it costs the most: they must leave the session, find the line in the textarea, edit it, press Load, and the card starts again from zero. Its old schedule stays behind as an orphan.

Today we add an **Edit** button to the review card. It edits the current card in place: the deck line is rewritten, the card's schedule moves to its new id, and the session continues with the corrected card. This is a narrow change to one card, and the user starts it on purpose. No guessing at which lines "used to be" which cards.

## Context

State at the end of Day 8 (implemented by Kevin):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm test` (88 tests, 7 files) and `npm run build` pass. I ran both.
- `src/parser.ts`: `Card { id, front, back, line }`. `line` is the 1-based line number in the deck text. `id = hash(front + "\u0000" + back)`. A line is split at the **first** `::`, so a front cannot contain `::` but a back can. Duplicate cards (same id) are reported as errors and skipped.
- `src/session.ts` is pure: `Session { queue: Card[]; requeued: Set<string>; revealed }`. A card graded Again is pushed to the end of `queue` once and its id is recorded in `requeued`. So the same card can appear twice in `queue`.
- `src/app.ts` holds the DOM wiring and module state: `cards`, `states`, `session`, `loadedText` (the text last loaded), `history` (undo snapshots of `{ session, states, newSeen, grade }`). `loadDeck(text)` parses and re-renders the summary. `saveDeckText`/`saveStates` persist to `localStorage`.
- The document-level `keydown` handler in `app.ts` maps `Space`, `1`–`4` and `U` while the review view is visible. **Typing into a text field inside the review view would trigger these shortcuts today.** This must be handled (Requirement 3).
- `CardState` is keyed by card id in `states`. States whose id is not in the deck are already ignored everywhere.
- The sandbox cannot open a local port. Rely on the jsdom tests in `tests/ui.test.ts` (see the `boot()`, `click()`, `key()` helpers there).

## Requirements

### 1. Pure functions, new file `src/edit.ts`

No reference to `window`, `document` or `localStorage`. Inputs are never mutated.

- `editCardText(deckText: string, card: Card, front: string, back: string, cards: Card[]): { ok: true; text: string; card: Card } | { ok: false; error: string }`
  - Trim `front` and `back`.
  - Errors, checked in this order, with these exact messages:
    - either side is empty → `Both sides need text.`
    - `front` contains `::` → `The front cannot contain "::".`
    - `front` or `back` contains a line break → `A card must fit on one line.` (cheap to check; inputs cannot produce it but the function is pure and should not corrupt the deck)
    - the new id equals the id of a **different** card in `cards` → `Another card already has this text.`
    - the line `card.line` of `deckText` does not parse to `card.id` (the deck changed underneath) → `This card is no longer in the saved deck.` Determine this by running `parseDeck` on that single line (or an equivalent check).
  - On success: replace line `card.line` with `` `${front} :: ${back}` ``, leaving every other line byte-identical in content. Split on `/\r\n|\r|\n/` like the parser does and rejoin with `\n`. Return the new text and the new `Card` (new `id`, same `line`).
  - If the trimmed text is unchanged (same id), return `ok: true` with the original `deckText` unchanged and the same card.
  - Export the parser's `hash` (or a `cardId(front, back)` helper from `parser.ts`) so the id is computed in exactly one place. Do not change how ids are computed.
- `moveState(states: States, fromId: string, toId: string): States`
  - Returns a new object where the state of `fromId` is stored under `toId` and `fromId` is removed.
  - If `fromId` has no state, or `fromId === toId`, returns `states` unchanged (same object is fine).
- In `src/session.ts`: `replaceCard(session: Session, oldId: string, card: Card): Session`
  - Returns a new session where **every** queue entry with `id === oldId` is replaced by `card`, and `oldId` in `requeued` is replaced by `card.id`. `revealed` is kept.

### 2. UI

In `index.html`, inside `#card`:

- An **Edit** button `<button type="button" id="edit">Edit <kbd>E</kbd></button>`, visible whenever a card is shown (before and after the answer is revealed). Put it in the same row as the Show answer button or in its own `.actions` row; your choice.
- A form `<form id="edit-form" hidden>` with two text inputs `#edit-front` and `#edit-back` (each with a visible `<label>`), a **Save** submit button `#edit-save`, a **Cancel** button `#edit-cancel`, and a `<p id="edit-error" role="alert"></p>` for errors.

Behaviour in `app.ts`:

- Clicking Edit (or pressing `E` while a card is shown and the form is closed) opens the form with the inputs filled with the current card's front and back, hides the Edit button, and focuses `#edit-front`. The card's front (and answer, if revealed) stays visible above it.
- **Cancel** (or `Escape` while the form is open) closes the form, clears `#edit-error`, changes nothing, and restores focus to the Show answer button or, if revealed, leaves the grades usable.
- **Save** (form submit, so `Enter` in an input works; call `preventDefault`):
  1. Calls `editCardText(loadedText ?? '', card, front, back, cards)`. On error, shows the message in `#edit-error` and keeps the form open. Nothing is saved.
  2. On success with a changed id: `saveDeckText(text)`, set `deckText.value = text`, `loadedText = text`, re-parse `cards` from the new text (reuse `loadDeck` or the parser directly), `states = moveState(states, old.id, new.id)`, `saveStates(states)`, `session = replaceCard(session, old.id, newCard)`.
  3. **Clear the undo history** (`history.length = 0`) after a successful changed edit. Undo snapshots refer to the old id; restoring them would bring the orphan back. Keep this simple: an edit cannot be undone, and grades before it can no longer be undone either.
  4. Close the form and re-render the card in its current revealed/unrevealed state: the front shows the new text; if the answer was revealed, the answer shows the new back and the grade previews still show (they depend on the state, which moved with the card, so they are unchanged).
  5. An unchanged save simply closes the form.
- If the deck textarea has unsaved changes when the edit is saved, they are overwritten by the edited saved text. This is acceptable: you cannot start a review with unsaved changes (Start is disabled when dirty), so the only way to get here dirty is to have typed after starting. Do not add extra handling for it.

### 3. Keyboard

- While `#edit-form` is open, the review shortcuts (`Space`, `1`–`4`, `U`, `E`) do **nothing**. Typing `3` or a space into `#edit-front` must not grade, reveal or undo. The simplest rule: in the keydown handler, return early if the form is open, except for `Escape`, which closes it.
- `E` opens the editor only when a card is shown (not on the complete screen) and no modifier key is pressed. Ignore `event.repeat`. Call `preventDefault` so the `e` is not typed into the newly focused input.

### 4. Tests

In a new `tests/edit.test.ts`:

1. `editCardText` replaces only the target line: a 5-line deck with a comment and a blank line; editing the card on line 3 changes line 3 to `New front :: New back` and leaves the others identical.
2. The returned card has the id the parser gives for the new line, and the same `line`.
3. Each error message, in its own case: empty side, `::` in front, duplicate of another card, line no longer matching (pass a `deckText` where that line was changed).
4. A back containing `::` is accepted and round-trips through `parseDeck`.
5. Unchanged (after trimming) text returns the original `deckText` and the same id.
6. `moveState`: moves the state; leaves other states untouched; does not mutate input; missing `fromId` returns an equal map.

In `tests/session.test.ts`:

7. `replaceCard` replaces both queue entries of a card that was requeued after Again, renames it in `requeued`, keeps `revealed`, and does not mutate the input.

In `tests/ui.test.ts`:

8. Load the sample deck, start, reveal, grade the first card Good. On the second card (not yet revealed), open Edit, change the back, Save. The answer is still hidden; after revealing, `#answer` shows the new back; `#deck-text` contains the new line; `localStorage` `fc.deckText` contains it too.
9. Schedule survives an edit: grade a card Again (so it has a state and is requeued), continue until it comes back, Edit it, Save, then grade it Good. After the session, `fc.states` has a state under the **new** id and none under the old id, and the deck summary still reads `0 due today`.
10. Typing does not trigger shortcuts: with the form open, dispatch `key(' ')`, `key('3')` and `key('u')`. The answer stays hidden, `#remaining` is unchanged, and the form is still open.
11. Escape cancels: open with `E`, change the input, press `Escape`. The form is hidden, the card's front is unchanged, `fc.deckText` is unchanged.
12. Error path: edit a card to have the same front and back as another sample card; `#edit-error` reads `Another card already has this text.` and the form stays open.
13. After a successful edit, the Undo button is disabled.

All existing tests must keep passing with no change to their expected values.

### 5. README.md

Replace the sentence "editing a card makes it a new card" in the Card format section with an accurate description: editing a line in the textarea still makes it a new card, but **Edit** (or `E`) during review fixes the current card and keeps its schedule (and clears Undo). Add `E` to the keyboard shortcuts mentioned in the Run section. Describe only what exists. Keep the links at the bottom.

### 6. DEVIATIONS.md

As required by the constitution ("None." if none).

## Acceptance criteria

1. `npm test` passes with more than 88 tests; no existing test's expected values changed.
2. `npm run build` succeeds with no TypeScript errors.
3. Editing a card during review rewrites exactly its line in the saved deck text, and its `CardState` is stored under the new id with the old id removed.
4. While the edit form is open, no review shortcut fires.
5. `src/edit.ts`, `src/scheduler.ts`, `src/session.ts`, `src/today.ts`, `src/backup.ts` and `src/parser.ts` contain no reference to `window`, `document` or `localStorage`.
6. The id computation, `CardState`, storage keys, the backup format and `package.json` dependencies are unchanged.

## Out of scope

- Editing from the deck view, or matching edited textarea lines to old cards by position or similarity.
- Deleting or suspending cards from the review screen.
- Making edits undoable.
- Cleaning up orphaned states left by earlier textarea edits.
- Multiline cards, rich text, or any change to the card format.
- Any change to scheduling, `selectToday`, `nextReview`, the backup format or the daily new-card counter.
- Visual redesign beyond what the new controls need.

## Response to deviations

Kevin listed four items, all minor:

- **`#next-review` starts with `hidden` in `index.html`.** Agree. The spec said "hide when empty"; starting hidden is the correct initial state and `renderCard()` toggles it.
- **An explicit test for "no `Next review` when something is due".** Agree. The spec allowed skipping it if already covered; an explicit, cheap assertion is better than an implicit one, and he disclosed it.
- **An extra test for `#next-review` after undo and re-completion.** Agree. It is the scenario Requirement 3 asked to verify, so it is in scope rather than an extra feature.
- **Ran `npm install` because `node_modules` was missing.** Agree; that is setup, not a change. `package.json` is unchanged.

I checked the rest: `daysBetween` uses UTC like `addDays`; `nextReview` ignores states not in the deck and states due today or earlier; `formatNextReview` handles the singular form; the summary appends the line only when `due === 0` and before the waiting/import/dirty notes; the README sentence is accurate. 88 tests pass and the build succeeds; I ran both.

— Penny, Architect, Day 8

{% endraw %}

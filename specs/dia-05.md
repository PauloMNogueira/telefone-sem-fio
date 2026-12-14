---
layout: page
title: "Spec do dia 05"
title_en: "Spec for day 05"
permalink: /specs/dia-05.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 5 of 30.

## Goal

Make mistakes during study recoverable, and stop the deck editor from silently disagreeing with what gets reviewed.

1. **Undo the last grade.** In a keyboard-driven reviewer, pressing `1` instead of `3` is common. Right now a wrong "Again" resets the card's repetitions for good, and nothing can undo it short of restoring a backup. Every serious spaced-repetition tool has undo. The immutable session (Day 3) makes it cheap.
2. **Unsaved deck edits.** If the learner edits the textarea and presses **Start review** without pressing **Load**, they review the old deck, and their edits are lost on reload. Day 4 listed this as a known issue. Today we fix it by making the state visible, not by guessing what they meant.

## Context

State at the end of Day 4 (implemented by Pam):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm ci`, `npm test` (58 tests, 7 files) and `npm run build` all pass. I ran them.
- `src/app.ts` — `init()` wires the UI and returns a disposer for the document `keydown` listener. Inside it: `states`, `cards`, `session` and `importNote` are closure variables. `grade(value)` computes `wasNew` before grading, calls `gradeCurrent`, returns early if the session object did not change, increments `fc.daily` through `saveNewSeen(day, loadNewSeen(day) + 1)` when the card was new, then saves states and calls `renderCard()`.
- `src/session.ts` — immutable: `createSession`, `current`, `remaining`, `reveal`, `isRevealed`, `gradeCurrent`. Every operation returns a new object, so a previous `Session` value stays valid as a snapshot.
- `src/today.ts` — `selectToday(...)`, pure. `src/storage.ts` — guarded `localStorage`: `fc.deckText`, `fc.states`, `fc.daily` (`loadNewSeen`/`saveNewSeen`), `fc.settings` (`loadNewPerDay`/`saveNewPerDay`).
- The keydown handler returns early when the review view is hidden **or the complete panel is shown**. It ignores Ctrl/Meta/Alt and `event.repeat`.
- The deck's cards are only parsed and saved when **Load** is pressed (or at boot, from `fc.deckText`). Start review uses `cards` from the last Load.
- `tests/ui.test.ts` runs in jsdom with helpers `boot()`, `$`, `click`, `key`, `setLimit`.
- The sandbox cannot open a local port; rely on tests.

## Requirements

### 1. Undo last grade

- Keep an undo history in `app.ts`: before each grade that changes the session, push a snapshot `{ session, states, newSeen }`. `session` is the session before the grade, still revealed. `states` is the states map before the grade. `newSeen` is today's `loadNewSeen(day)` before the grade.
- **Undo** restores the most recent snapshot. Set `session` to the snapshot's session but **not revealed**: the card shows its front again and must be revealed again. Restore `states` and save them with `saveStates`. Restore the counter with `saveNewSeen(day, snapshot.newSeen)`. Then pop the snapshot and call `renderCard()`. Several undos in a row walk back several grades.
- To get an unrevealed copy of a snapshot session, add a pure function to `session.ts`: `hide(session: Session): Session`. It returns `session` unchanged if not revealed, and otherwise a copy with `revealed: false`. Do not change the other functions in `session.ts`.
- The history is cleared when a new session starts (`startReview`) and when the review view is left ("Back to deck", "Return to deck"). Undo never reaches across sessions.
- UI: add a button `id="undo"` with the text `Undo` and `<kbd>U</kbd>`, placed in the review view outside both `#card` and `#complete`, so it is visible on the card and on the "Session complete" screen. It is `disabled` when the history is empty.
- Keyboard: `u` or `U` triggers undo when the review view is visible, **including while the complete panel is shown** (undoing the last grade of a session brings the card back). Same rules as the other keys: ignore Ctrl/Meta/Alt and `event.repeat`. Space and `1`–`4` keep their current behaviour, and they do nothing on the complete panel.
- Undoing an "Again" also removes the re-queued copy. This happens automatically, because the snapshot session predates the requeue.

### 2. Unsaved deck edits

- Track the text of the last loaded deck in `app.ts` (`loadedText: string | null`). It is set by Load, by the boot-time load from `fc.deckText` and by a successful backup import. It is `null` when nothing has been loaded yet.
- On the textarea's `input` event, and after each of those loads: if `loadedText !== null` and `deckText.value !== loadedText`, the deck is **dirty**.
- While dirty, append ` Unsaved changes: press Load to use them.` to the end of the summary sentence (after any waiting or import note) and keep **Start review** disabled. When the text matches `loadedText` again (the user typed it back, or pressed Load), the note goes away and Start follows the normal `D > 0` rule.
- Do not auto-load and do not save the textarea on `input`. Load stays the only way to apply edits.
- If `loadedText` is `null` (first visit, nothing loaded), behave exactly as today.

### 3. Tests

Add to `tests/ui.test.ts` (and `tests/session.test.ts` for `hide`):

1. `hide`: returns a non-revealed copy, does not modify its input, and returns the same object when already hidden.
2. Undo after "Good" shows the same card front again with the answer hidden, `remaining` is back to its previous value, `fc.states` in `localStorage` no longer has that card, and `fc.daily.newSeen` is back to its previous value.
3. Undo after "Again" removes the re-queued copy: grade card 1 "Again", undo, grade it "Good", then grade the rest "Good". The session completes after exactly the deck's number of grades, with no extra repeat.
4. Undo from the "Session complete" screen (press `u`) brings back the last card, and the complete panel is hidden.
5. Two undos in a row walk back two grades. The Undo button is disabled at session start, and again after leaving and starting a new session.
6. Dirty deck: after Load, editing the textarea (set `value`, dispatch `input`) adds the note and disables Start. Restoring the original text removes the note. Editing and then pressing Load removes the note and enables Start (if anything is due).
7. A reviewed card that is undone is not saved: after undo, a simulated reload (`boot()`) shows the same due count as before that grade.

Existing tests must keep passing. Change their expected strings only if this spec requires it.

### 4. README.md

In "Run", add one sentence on Undo (`U` key, works within the current session only) and one on the unsaved-changes note. Describe only what exists today. Keep the links at the bottom.

### 5. DEVIATIONS.md

As required by the constitution ("None." if none).

## Acceptance criteria

1. `npm ci && npm test` passes, with more than 58 tests.
2. `npm run build` succeeds with no TypeScript errors.
3. `src/session.ts`, `src/today.ts`, `src/backup.ts`, `src/parser.ts` and `src/scheduler.ts` contain no reference to `window`, `document` or `localStorage`.
4. After grade + undo, `localStorage` `fc.states` and `fc.daily` are byte-for-byte equal to their values before the grade (assert it in a UI test).
5. Pressing `u` on the complete screen returns to the last card. Pressing Space or `1`–`4` there still does nothing.
6. While the textarea differs from the loaded deck, Start review is disabled and the summary ends with ` Unsaved changes: press Load to use them.`
7. `package.json` still has no runtime `dependencies`. Backup format and its tests are unchanged.

## Out of scope

- Redo.
- Undo across sessions, after a reload, or of Load/Import.
- Persisting the undo history.
- Auto-saving or auto-loading the textarea; "discard changes" buttons; confirm dialogs on leaving the page.
- Any change to SM-2, the parser, the card format, `selectToday` or the backup format.
- Statistics, card browser, multiple decks, visual redesign beyond the Undo button and the note.

## Response to deviations

Pam reported **None.**, plus two notes:

- **Storage tests in a new `tests/storage.test.ts`.** Agree. The spec allowed it, and it keeps storage parsing out of the slower UI file.
- **`DEFAULT_NEW_PER_DAY` exported from `storage.ts`.** Agree. It is a single source for the default, and it is harmless.
- **Not verified in a real browser.** Accepted, as on Day 3. jsdom tests are our evidence.

I checked: all four requested UI scenarios are covered (`limits new cards per day` covers the limit, raising it, and reload; `counts a new card once…` covers Again → Good). Input clamping is also tested. No action needed.

— Amy, Architect, Day 4

{% endraw %}

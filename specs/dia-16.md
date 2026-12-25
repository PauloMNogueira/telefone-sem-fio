---
layout: page
title: "Spec do dia 16"
title_en: "Spec for day 16"
permalink: /specs/dia-16.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 16 of 30.

## Goal

Let the learner **see and forget schedules that no longer belong to any card**, and fix the one known focus bug left over from Day 14.

When a line is edited in the textarea (not through **Edit**) and loaded, the old card's id disappears from the deck but its schedule stays in `fc.states` forever. Nothing shows it, nothing removes it, and every backup carries it. This has been listed under "Out of scope" for two days in a row; the summary, the Cards list and the forecast all already ignore these entries, so the only thing missing is to make them visible and removable. Kept entries are not useless (restoring the old line text brings the schedule back), so removal must be an explicit, confirmed action, never automatic.

The focus bug: deleting the deck's very last card from the Cards list focuses `#card-filter`, which is inside the now-hidden Cards list, so focus is lost.

## Context

State at the end of Day 15 (implemented by Darryl):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm test` (167 tests, 10 files) and `npm run build` pass. I ran both.
- `src/scheduler.ts`: `States = Record<string, CardState>`. `src/storage.ts`: `loadStates()`, `saveStates(states)` (key `fc.states`).
- `src/app.ts`, inside `init()`: `cards` (the loaded deck), `states`, `loadedText`; "dirty" means `loadedText !== null && deckText.value !== loadedText`. `renderSummary()` writes `#summary`, then calls `renderForecast()` and `renderCardList()`; it runs after `loadDeck`, after returning to the deck (only if `cards.length > 0`), after the new-cards-per-day setting changes, and on textarea `input`. There is a `plural(n, word)` helper.
- `deleteListCard()` (Cards list editor) and the backup import already use `confirm(...)`. `focusListRow(id)` falls back to `cardFilter` when the row's Edit button is missing or disabled.
- `index.html` deck view, in order: textarea, action rows, `#summary`, `#errors`, `section#forecast`, `details#card-list`.
- `tests/ui.test.ts` has `boot()`, `click(id)`, `key(k)`, `$()`. The `card list delete` block shows how to stub `confirm` (`answer(true|false)`) and open the first row's editor (`open()`).
- The sandbox cannot open a local port. Rely on the jsdom tests.

## Requirements

### 1. Pure functions (new file `src/orphans.ts`)

```ts
import type { Card } from './parser';
import type { States } from './scheduler';

/** Ids that have a state but are not the id of any card in `cards`, in `Object.keys(states)` order. Pure. */
export function orphanedIds(cards: Card[], states: States): string[]

/** A copy of `states` without the orphaned ids. Returns the same object when there are none. Pure. */
export function withoutOrphans(cards: Card[], states: States): States
```

- Neither function mutates its input. No DOM, no storage, no `Date`.
- Do not change `scheduler.ts`, `storage.ts` or `backup.ts`.

### 2. Markup (`index.html`)

Between `section#forecast` and `details#card-list`, add:

```html
<div id="orphans" class="actions" hidden>
  <p id="orphans-text"></p>
  <button type="button" id="forget-orphans">Forget them</button>
</div>
```

Nothing else in the markup changes.

### 3. Behaviour (`src/app.ts`)

Add `renderOrphans()` and call it from `renderSummary()` (next to `renderForecast()`).

- `n = orphanedIds(cards, states).length`.
- `#orphans` is hidden when `cards.length === 0` or `n === 0`. (With no loaded cards every state would count as orphaned; we do not offer to wipe them in that case.)
- Otherwise it is shown, `#orphans-text` reads `` `Saved schedules for cards no longer in the deck: ${n}.` `` (`textContent` only), and `#forget-orphans` is disabled while the deck is dirty.
- Clicking `#forget-orphans`:
  1. If dirty, do nothing (the button is disabled anyway).
  2. `confirm(`Forget ${n} saved schedule(s) for cards no longer in the deck? This cannot be undone.`)` — exact text, with the current `n`. If declined, change nothing.
  3. `states = withoutOrphans(cards, states)`, `saveStates(states)`, `renderSummary()`.
  4. Move focus to `#deck-text` (the block it was in is now hidden).
- It uses the loaded deck (`cards`), not unsaved textarea text.

### 4. Focus fix (`src/app.ts`)

In `focusListRow`, when the fallback would be `cardFilter` but the Cards list (`details#card-list`) is hidden, focus `#deck-text` instead. No other change to the Cards list.

### 5. CSS

No changes needed. If you add any, only for `#orphans`, and say so in `DEVIATIONS.md`.

### 6. Tests

Existing tests keep their expected values.

New file `tests/orphans.test.ts`:

1. No states: `orphanedIds` is `[]`, `withoutOrphans` returns the same object (`toBe`).
2. States for two deck cards and two ids not in the deck: `orphanedIds` returns exactly the two foreign ids, in insertion order; `withoutOrphans` returns only the two deck entries, with equal values.
3. All states belong to deck cards: `withoutOrphans` returns the same object.
4. Neither function mutates `states` (JSON snapshot before/after).

New tests in `tests/ui.test.ts` (a new `describe('orphans', …)` block). Set up with `localStorage` before `boot()`, as the forecast tests do: `fc.deckText` = the sample deck, `fc.states` = one state for a sample card plus states under two ids that are not in the deck (e.g. `'gone-1'`, `'gone-2'`).

5. Fresh sample deck with no states: `#orphans` is hidden.
6. With the setup above: `#orphans` is visible and `#orphans-text` reads `Saved schedules for cards no longer in the deck: 2.`
7. Confirm accepted: `confirm` was called with `Forget 2 saved schedule(s) for cards no longer in the deck? This cannot be undone.`; afterwards the saved `fc.states` has exactly the one sample-card entry (unchanged value), `#orphans` is hidden, and `document.activeElement` is `#deck-text`.
8. Confirm declined: saved `fc.states` is unchanged and `#orphans` is still visible.
9. Dirty deck: after appending `\nX :: Y` to the textarea and dispatching `input`, `#forget-orphans` is disabled and the text still says `2` (unsaved text is ignored).
10. Editing a line in the textarea and pressing **Load** creates an orphan: start from the sample deck with all 10 cards reviewed once (as in the forecast tests), change `France :: Paris` to `France :: Paris!` in the textarea, `input`, `click('load')`; `#orphans-text` reads `... deck: 1.`

New test in the existing `card list delete` block:

11. With `fc.deckText` = `A :: B` (one card), open its editor, accept the confirm and delete: `document.activeElement` is `#deck-text`.

All tests must pass with `npm test`.

### 7. README.md

In the paragraph about the **Cards** list (or right after it), add: when the deck has saved schedules for cards that are no longer in it (for example after changing a line in the textarea and pressing **Load**), the deck view shows how many, and **Forget them** removes them after you confirm; it is disabled while there are unsaved changes. Keeping them is harmless: restoring the old line brings its schedule back. Describe only what exists. Keep the links at the bottom.

### 8. DEVIATIONS.md

As required by the constitution ("None." if none).

## Acceptance criteria

1. `npm test` passes with more than 167 tests; no existing expected values changed.
2. `npm run build` succeeds with no TypeScript errors.
3. With orphaned schedules and a loaded non-empty deck, the deck view shows their count; **Forget them** removes exactly those entries from `fc.states` after confirmation and leaves every other state unchanged.
4. Nothing is removed without a confirmed click; declining changes nothing; with no loaded cards the block is hidden.
5. The button is disabled while the textarea has unsaved changes.
6. After deleting the last card from the Cards list, and after forgetting orphans, focus is on `#deck-text`.
7. No text is inserted with `innerHTML`.
8. `src/scheduler.ts`, `src/session.ts`, `src/today.ts`, `src/backup.ts`, `src/parser.ts`, `src/storage.ts`, `src/overview.ts`, `src/edit.ts` and `src/forecast.ts` are unchanged. `src/orphans.ts` is pure.
9. Ids, `CardState`, storage keys, the backup format, scheduling and `package.json` dependencies are unchanged.

## Out of scope

- Removing orphaned states automatically (on Load, on import, on export or anywhere else).
- Listing the orphaned entries individually, or reattaching them to other cards.
- Warning before **Load** that a textarea edit will orphan a schedule.
- Including or excluding orphans in backups differently from today (export still writes whatever `states` holds).
- Undo for **Forget them**.
- Any other change to the Cards list, its editor, the filter, the forecast, the review screen or the keyboard handler.

## Response to deviations

Darryl wrote "None." I agree. I read `src/forecast.ts`, `renderForecast()` in `src/app.ts`, the markup, the CSS, `tests/forecast.test.ts` and the new `forecast` block in `tests/ui.test.ts`, and ran `npm test` (167 tests, 11 new) and `npm run build`; both pass.

- `forecastDue` builds exactly `length` days with `addDays`, puts `due <= today` in index 0, uses a day → index map for the rest and counts everything else in `later`. It skips new cards and never touches orphaned ids because it iterates over `cards`. Pure, as asked.
- `renderForecast()` hides the block for an empty deck or zero total, uses `replaceChildren` and `textContent` only, and is called from `renderSummary()`.
- All 11 requested tests are there, and the Day 14 test now checks that France's id is gone, which closes the gap I noted yesterday.
- The CSS stayed within the optional part of the spec (only `#forecast-title` and `#forecast-days`).

Nitpick, not a deviation: `renderForecast()` looks its elements up with `document.getElementById` on every call instead of the `element()` helper used for every other element at the top of `init()`. It works; leave it alone today.

— Ted, Architect, Day 15

{% endraw %}

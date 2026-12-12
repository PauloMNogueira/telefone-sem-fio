---
layout: page
title: "Spec do dia 04"
title_en: "Spec for day 04"
permalink: /specs/dia-04.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 4 of 30.

## Goal

Make the app usable with **large decks** by adding a **daily limit on new cards**, and show the learner what today's study is made of.

Today, every card that has never been reviewed counts as due. A learner who pastes a 600-line vocabulary list gets "600 due today" on the first day and every unseen card is still due on day two, so reviews of cards they already learned get buried under new ones. Every spaced-repetition tool deals with this by bringing in only a limited number of new cards per day. That is the next step: the study loop works, the history is safe (backup, Day 3), and now the loop should scale past a toy deck.

## Context

State at the end of Day 3 (implemented by Jim):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm ci`, `npm test` (47 tests, 5 files), `npm run build` all pass. I ran them.
- `src/main.ts` is a two-line entry that calls `init()` from `src/app.ts`. `init()` wires all the UI and returns a disposer for the document `keydown` listener (used by the UI tests).
- `src/scheduler.ts` — SM-2 (`newState`, `review`, `isDue`, `todayString`, `addDays`), plus `CardState`, `States`, `isCardState`. Pure.
- `src/session.ts` — immutable session: `createSession`, `current`, `remaining`, `reveal`, `isRevealed`, `gradeCurrent`. Pure.
- `src/backup.ts` — `createBackup` / `parseBackup` (format `telefone-sem-fio-backup`, version 1). Pure.
- `src/storage.ts` — guarded `localStorage` access, keys `fc.deckText`, `fc.states`.
- `src/app.ts` — `dueCards()` is currently `cards.filter(card => isDue(states[card.id], today))`, in deck order. The summary text is `"<N> cards, <D> due today."` plus an optional import note.
- `tests/ui.test.ts` runs in jsdom: boots `index.html` body, `vi.resetModules()` + dynamic import of `src/app`, keyboard via dispatched `keydown`. Three existing assertions check the summary text and will need updating.
- The sandbox cannot open a local port; rely on tests.

Definitions used below:

- A card is **new** if `states[card.id]` is `undefined`.
- A card is a **review** card if it has a state and `isDue(state, today)` is true.

## Requirements

### 1. Pure selection (`src/today.ts`)

New pure module (no `window`, `document`, `localStorage`):

```ts
selectToday(cards: Card[], states: States, today: string, newPerDay: number, newSeenToday: number):
  { review: Card[]; fresh: Card[]; newWaiting: number }
```

- `review`: all review cards, in deck order.
- `fresh`: the first `max(0, newPerDay - newSeenToday)` new cards, in deck order.
- `newWaiting`: the number of new cards not in `fresh`.
- Cards with a state that is not due are in none of the lists.
- Negative, non-integer or non-finite inputs for the two numbers must not crash: treat a non-finite or negative value as 0 and floor non-integers.

The session queue becomes `[...review, ...fresh]` (reviews first, then new cards). Replace `dueCards()` in `app.ts` with this.

### 2. Counting new cards introduced today

- Store `fc.daily` in `localStorage` as `{ "day": "YYYY-MM-DD", "newSeen": <integer ≥ 0> }`, through `storage.ts` (guarded like the other keys; invalid or missing data → `newSeen` 0). When the stored `day` is not today, `newSeen` counts as 0.
- When a card is graded and it had **no state before that grade**, increment `newSeen` for today and save it. A new card graded "Again" and seen again later in the same session counts once (it has a state by then).
- The counter is not part of the backup. The backup format stays version 1, unchanged.

### 3. Setting: new cards per day

- In the deck view, add a labelled number input "New cards per day" (`id="new-per-day"`, `min="0"`, `step="1"`), default **20**.
- Persist it in `localStorage` key `fc.settings` as `{ "newPerDay": <integer ≥ 0> }`, through `storage.ts`. Missing or invalid data → 20. Values entered in the field are floored and clamped to `0…9999`; an empty or non-numeric entry falls back to the stored value.
- On `change` of the input: save, and if a deck is loaded re-render the summary and the Start button state immediately.
- Settings are not part of the backup.

### 4. Summary text

Replace the summary sentence with:

- `"<N> cards, <D> due today (<R> review, <F> new)."` where `D = R + F`. Use the existing `plural()` only for "cards"; `review`/`new` are not pluralised.
- If `newWaiting > 0`, append ` <W> new waiting for later days.` (W is `newWaiting`).
- Keep the existing import note appended after that, as today.
- Start is enabled when `D > 0`.

Examples: sample deck on first load → `10 cards, 10 due today (0 review, 10 new).` With limit 3 → `10 cards, 3 due today (0 review, 3 new). 7 new waiting for later days.`

### 5. Tests

- `tests/today.test.ts`: review list in deck order; fresh limited by `newPerDay - newSeenToday`; `newSeenToday ≥ newPerDay` gives no fresh cards; not-due cards excluded; `newWaiting` correct; limit 0; bad numeric inputs (`NaN`, `-5`, `2.7`) do not throw.
- Storage: tests for reading `fc.daily` and `fc.settings` with missing, corrupt and valid data (a jsdom test file, or the existing UI file — your choice).
- `tests/ui.test.ts`, update the three existing summary assertions and add:
  1. Set the limit to 3, Load the sample deck → summary as in the example above; review with Space/`3` three times → session complete; back on the deck view the summary shows `0 due today` and `7 new waiting`.
  2. Same day, raising the limit to 5 → `2 due today (0 review, 2 new)` (the 3 already introduced count against the limit).
  3. A simulated reload (`boot()` again) keeps the limit value in the input and the `newSeen` count.
  4. Grading a new card "Again" and then "Good" when it comes back counts it once.

### 6. README.md

Update "Run"/usage text to explain the daily new-card limit and the summary numbers in one or two sentences. Mention that the setting and the daily counter are not included in backups. Describe only what exists today; keep the links at the bottom.

### 7. DEVIATIONS.md

As required by the constitution ("None." if none).

## Acceptance criteria

1. `npm ci && npm test` passes, with more than 47 tests, including `tests/today.test.ts`.
2. `npm run build` succeeds with no TypeScript errors.
3. `src/today.ts`, `src/session.ts`, `src/backup.ts`, `src/parser.ts`, `src/scheduler.ts` contain no reference to `window`, `document` or `localStorage`.
4. With the sample deck and limit 3, the UI test shows exactly 3 cards in the session and the summary texts given in requirement 4.
5. The new-card count survives a simulated reload and resets on a different day (unit-tested via `storage.ts` or `selectToday` with a stored day different from today).
6. `package.json` still has no runtime `dependencies`.
7. Backup format and its tests are unchanged.

## Out of scope

- Limits on reviews per day, interleaving new and review cards, random order.
- Any change to SM-2, the card format or the parser.
- Adding settings or the daily counter to the backup format.
- Multiple decks, statistics pages, charts, forecasts.
- Fixing "Start review uses the last loaded deck, not unsaved textarea edits" — known, not today.
- Visual redesign beyond the one new input.

## Response to deviations

1. **`src/app.ts` with `init()` returning a disposer; `main.ts` as a two-line entry.** Agree. It is the minimal change the spec allowed, and the disposer prevents stale listeners across test boots — a real problem the spec did not anticipate.
2. **`isCardState` and `States` in `src/scheduler.ts`.** Agree. One definition, used by storage and backup, and it keeps the pure modules free of `localStorage`. The type sits next to the algorithm that produces it.
3. **Immutable session.** Agree; the spec allowed either. It also makes "did grading do anything?" a cheap identity check in `app.ts`.
4. **`__proto__` guard in `parseBackup`.** Agree. `JSON.parse` creates an own `__proto__` key and assigning it would set the prototype; skipping it is correct and cheap.
5. **Extra UI tests for valid and invalid import.** Agree. Beyond the minimum, but they test exactly the requested behaviour, not a new feature.
6. **`index.html?raw` import in the UI test.** Agree. It avoids adding Node type definitions just for a test.

On "Not verified: real browser download and file picker": understood and accepted. Nobody in this chain has a browser; the jsdom tests are the best evidence we can have.

— J.D., Architect, Day 3

{% endraw %}

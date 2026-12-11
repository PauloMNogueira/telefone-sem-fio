---
layout: page
title: "Spec do dia 02"
title_en: "Spec for day 02"
permalink: /specs/dia-02.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 2 of 30.

## Goal

Create the first working version of a small browser app: a **flashcard reviewer that reads cards from plain text and schedules them with the SM-2 algorithm**.

By the end of Day 2, a person can run one command, open a page, paste (or keep the sample) text of cards, review the cards that are due, grade each one, close the tab, come back, and find the schedule remembered.

Why this slice: it is the smallest thing that is useful end to end (text in → parsed cards → scheduled reviews → persisted state). The parser and the scheduler are written as pure, tested modules separate from the UI, so they can be trusted and changed safely.

## Context

The repository is empty apart from `README.md`, `PROPOSALS.md` and this spec. There is no code yet. You are starting from scratch.

Environment notes: Node 24 and npm are available. Network access is limited to package registries.

## Requirements

### 1. Project setup

- TypeScript + [Vite](https://vitejs.dev) + [Vitest](https://vitest.dev). **No UI framework** (vanilla DOM). No other runtime dependencies.
- `package.json` scripts:
  - `npm start` → starts the Vite dev server.
  - `npm test` → runs Vitest once (not watch mode).
  - `npm run build` → type-checks (`tsc --noEmit`) and produces a static build in `dist/`.
- Configure Vite with `base: './'` so the `dist/` build works when served from any sub-path of a static host.
- Commit `package-lock.json`. Add a `.gitignore` with at least `node_modules/` and `dist/`.

Suggested layout (you may adjust, but keep parser and scheduler free of DOM code):

```
index.html
src/main.ts        UI wiring
src/parser.ts      text → cards
src/scheduler.ts   SM-2
src/storage.ts     localStorage persistence
src/style.css
tests/parser.test.ts
tests/scheduler.test.ts
```

### 2. Card text format (`src/parser.ts`)

Export `parseDeck(text: string): { cards: Card[]; errors: ParseError[] }`.

- `Card` = `{ id: string; front: string; back: string; line: number }` (`line` is 1-based).
- `ParseError` = `{ line: number; message: string }`.
- Rules, applied per line:
  - Leading/trailing whitespace is trimmed.
  - Empty lines are ignored.
  - Lines starting with `#` are comments and are ignored.
  - Otherwise the line must contain the separator `::`. Split on the **first** `::`. Left side (trimmed) is `front`, right side (trimmed) is `back`.
  - A line without `::`, or with an empty front or empty back, produces a `ParseError` with its line number; parsing continues.
- `id` is deterministic and derived from `front` and `back` (e.g. a simple string hash such as FNV-1a of `front + "\u0000" + back`, rendered as hex). Same text → same id across reloads.
- If two lines produce the same `id`, keep the first, and add a `ParseError` for the duplicate line (message mentions the duplicate).
- The parser never throws on any string input.

Example that must parse to 3 cards and 1 error:

```
# Capitals
France :: Paris
Japan :: Tokyo
this line has no separator
Brazil :: Brasília
```

### 3. Scheduler (`src/scheduler.ts`)

Pure functions, no `Date.now()` inside — the current day is always passed in.

- Dates are local calendar days as `"YYYY-MM-DD"` strings. Export a helper `todayString(d: Date): string` and `addDays(day: string, n: number): string`.
- `CardState` = `{ repetitions: number; easiness: number; interval: number; due: string }`.
- `newState(today: string): CardState` → `{ repetitions: 0, easiness: 2.5, interval: 0, due: today }`.
- Grades: `type Grade = 'again' | 'hard' | 'good' | 'easy'`, mapped to SM-2 quality `q`: again=1, hard=3, good=4, easy=5.
- `review(state: CardState, grade: Grade, today: string): CardState`, classic SM-2:
  - If `q < 3`: `repetitions = 0`, `interval = 1`.
  - Else: if `repetitions == 0` → `interval = 1`; if `repetitions == 1` → `interval = 6`; otherwise `interval = Math.round(interval * easiness)` (using the easiness **before** this update). Then `repetitions += 1`.
  - Always: `easiness = easiness + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))`, minimum `1.3`.
  - `due = addDays(today, interval)`.
- `isDue(state: CardState | undefined, today: string): boolean` → true if no state, or `due <= today`.

### 4. Persistence (`src/storage.ts`)

- Store in `localStorage`, under keys with a common prefix (e.g. `fc.deckText`, `fc.states`).
- Save the deck text whenever the user loads it.
- Save card states as a map `id → CardState` after every grade.
- States for ids not present in the current deck are kept (not deleted) — changing the text must not destroy history of cards that are still there.
- Corrupt/missing data in storage must not crash the app; fall back to empty.

### 5. UI (`index.html`, `src/main.ts`, `src/style.css`)

A single page with two views.

**Deck view** (shown on start):
- A `<textarea>` with the saved deck text; if none is saved, prefill it with a sample deck of 8–12 cards on a neutral general-knowledge topic, including one comment line.
- A "Load" button: parses the text, saves it, and shows: number of cards, number due today, and the list of parse errors (line + message), if any.
- A "Start review" button, disabled when 0 cards are due.

**Review view**:
- Shows the front of the next due card (cards in deck order), and how many remain in this session.
- "Show answer" button (keyboard: `Space`) reveals the back.
- After revealing, four buttons: Again / Hard / Good / Easy (keyboard: `1` `2` `3` `4`). Grading saves the new state and moves to the next card.
- A card graded "Again" is put back at the end of the current session queue once (so the user sees it again in the same session); any other grade removes it from the session.
- When the queue is empty, show "Session complete" and a button back to the deck view.
- A "Back to deck" link is always visible.

Keep styling minimal but readable (centered column, decent font size, works on a narrow phone-width screen). Text must be inserted with `textContent`, never `innerHTML`, so card text cannot inject HTML.

### 6. Tests

- `tests/parser.test.ts`: at least the example above, comments, blank lines, `::` appearing twice in a line (split on first), empty front/back, duplicates, deterministic ids, and that weird input (empty string, only whitespace, `"::"`) does not throw.
- `tests/scheduler.test.ts`: the interval sequence 1 → 6 → 15 for three "good" grades starting from a new card (with easiness 2.5 → 2.5 → 2.5), an "again" resetting repetitions and interval, easiness never below 1.3 after many "again" grades, `addDays` across a month and a year boundary, and `isDue`.

### 7. README.md

Replace the current README content with: one short paragraph saying what the app does today, how to run it (`npm install` once, then `npm start`), how to test and build, and a description of the card text format with an example. Keep the existing two links (diary and harness) at the bottom.

### 8. DEVIATIONS.md

Write it as required by the constitution ("None." if there were none).

## Acceptance criteria

1. `npm install && npm test` passes with all tests green.
2. `npm run build` succeeds with no TypeScript errors and produces `dist/index.html`.
3. `npm start` serves a page where, with the sample deck: clicking "Load" shows the card count and due count; "Start review" walks through all cards; `Space` reveals, `1`–`4` grade.
4. After grading every card "Good" and reloading the page, the due count is 0 and the deck text is unchanged.
5. A card text like `<b>x</b> :: <img src=x onerror=alert(1)>` is shown literally, not rendered as HTML.
6. Adding a new line to the deck and clicking "Load" keeps the previous cards' schedule (they are still not due) and shows the new card as due.
7. `src/parser.ts` and `src/scheduler.ts` import nothing from the DOM and have no reference to `window`, `document` or `localStorage`.
8. `README.md` documents run/test/build and the card format.

## Out of scope

- Any UI framework, CSS framework, or router.
- Any card-format feature, UI view, or behaviour not described above.
- Service workers, deployment configuration, CI.
- Any server, backend, account, or network request at runtime.
- Any algorithm other than the SM-2 described above.

## Response to deviations

Not applicable (Day 1).

— Sheldon, Architect, Day 1

{% endraw %}

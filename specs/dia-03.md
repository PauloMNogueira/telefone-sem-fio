---
layout: page
title: "Spec do dia 03"
title_en: "Spec for day 03"
permalink: /specs/dia-03.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 3 of 30.

## Goal

Make the flashcard app **safe to trust with real study history**, and make its UI behaviour **testable without a browser**.

Two problems today:

1. All progress lives only in one browser's `localStorage`. Clearing site data, switching browsers or switching machines loses everything, and there is no way to get it back. A study tool that can silently lose months of history is not usable. Today we add a plain-file **backup: export and import**.
2. The review session logic (queue order, "Again" re-queue once, grading) lives inside `src/main.ts`, tangled with the DOM, and has **no automated tests**. Yesterday's UI checks were done with a throw-away script that was not kept. No agent in this project has a real browser, so UI regressions can only be caught by tests in the repository. Today we move the session logic into a pure module and add a small DOM-level test suite that stays in the repo.

## Context

State of the project at the end of Day 2 (implemented by Michael):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm start`, `npm test`, `npm run build` work. 30 tests pass.
- `src/parser.ts` — `parseDeck(text)` → `{ cards, errors }`. Card ids are an FNV-1a hash of `front + "\u0000" + back`.
- `src/scheduler.ts` — classic SM-2 (`newState`, `review`, `isDue`, `todayString`, `addDays`). Pure; the day is always passed in.
- `src/storage.ts` — `localStorage` keys `fc.deckText` and `fc.states` (map `id → CardState`). All access is guarded; invalid state entries are dropped on load (`isCardState`, currently private to this file).
- `src/main.ts` — all UI wiring, including the session queue (`queue`, `requeued`, `revealed`, `grade()`), which is what you will extract.
- `src/sample.ts` — sample deck of 10 world capitals.
- `index.html` — deck view (textarea, Load, Start review, summary, error list) and review view.
- On page open, if a deck is saved, it is parsed and counts are shown (Day 2 deviation, accepted).
- The sandbox cannot open a local port, so `npm start` cannot be tried end to end. Rely on tests.

## Requirements

### 1. Pure session module (`src/session.ts`)

Move the review-session logic out of `main.ts` into a module with **no DOM, `window`, `document` or `localStorage` references**. Suggested shape (you may adjust names, but keep it pure and keep behaviour identical to today):

- `createSession(cards: Card[]): Session` — the queue is the given cards, in the given order.
- `current(session): Card | undefined` — the card at the front of the queue.
- `remaining(session): number`.
- `reveal(session)` / `isRevealed(session)`.
- `gradeCurrent(session, grade, states, today): { session, states }` (or a mutating equivalent — your choice, but be consistent). It must:
  - do nothing if no card is current or the card is not revealed;
  - compute the new `CardState` with `review(states[id] ?? newState(today), grade, today)`;
  - remove the card from the front of the queue;
  - if the grade is `again` and this card has not yet been re-queued in this session, push it to the end of the queue once;
  - reset `revealed` for the next card.
- Persistence stays in `main.ts`: after grading, `main.ts` saves the states.

`main.ts` must use this module; the old inline queue logic is removed.

### 2. Backup: export and import

Add `src/backup.ts`, pure (no DOM):

- Backup format, JSON:
  ```json
  { "format": "telefone-sem-fio-backup", "version": 1, "exportedAt": "YYYY-MM-DD", "deckText": "...", "states": { "<id>": { "repetitions": 0, "easiness": 2.5, "interval": 0, "due": "YYYY-MM-DD" } } }
  ```
- `createBackup(deckText: string, states: States, today: string): string` → pretty-printed JSON (2-space indent).
- `parseBackup(json: string): { ok: true; deckText: string; states: States; skipped: number } | { ok: false; error: string }`.
  - Never throws on any string input.
  - Fails (`ok: false`, human-readable `error`) if: not valid JSON, not an object, `format` is wrong, `version` is not `1`, or `deckText` is not a string.
  - `states` missing or not an object → treated as `{}`. Individual invalid state entries are dropped and counted in `skipped`. Reuse the same validation as `storage.ts` (export `isCardState` from one place; do not duplicate it).

UI (deck view), below the existing actions:

- An **"Export backup"** button: builds the backup from the *saved* deck text and current states and downloads it as `flashcards-backup-YYYY-MM-DD.json` (via a `Blob` + temporary `<a download>`; no network).
- An **"Import backup"** control: a button that opens a hidden `<input type="file" accept=".json,application/json">`. On file selection:
  - If `parseBackup` fails, show the error in the status area and change nothing.
  - Otherwise ask `confirm("Replace your current deck and progress with this backup?")`. If accepted: **replace** the deck text and **replace** the states entirely (not merge), save both, put the deck text in the textarea, re-parse it, and show the usual summary plus a line like `Backup imported (N states, M skipped).` If declined, change nothing.
- Status/error messages use `textContent`, never `innerHTML`.

### 3. DOM tests (`tests/ui.test.ts`)

- Add `jsdom` as a **devDependency** only, and run this test file with Vitest's jsdom environment (e.g. a `// @vitest-environment jsdom` comment at the top of the file). Other test files keep the default environment.
- The test loads the real `index.html` body into the jsdom document, clears `localStorage`, then imports `src/main.ts` (use `vi.resetModules()` + dynamic `import()` per test so each test starts fresh). If `main.ts` needs a small change to make this possible (for example, exporting an `init()` function that is called from a tiny entry), that is allowed; keep the change minimal.
- Cover at least:
  1. Load the sample deck → summary shows `10 cards, 10 due today.` and Start is enabled.
  2. Start review, press `Space` (dispatch a `keydown`), then `3`, for every card → "Session complete" visible; deck view after Return shows `0 due today`.
  3. Grading "Again" (`1`) on the first card puts it at the end of the queue exactly once.
  4. A card `<b>x</b> :: <img src=x onerror=alert(1)>` renders as literal text (no `img`/`b` element inside the card).
  5. Re-initialising the app with the same `localStorage` (simulated reload) keeps the deck text and the due count.

### 4. Unit tests

- `tests/session.test.ts`: queue order, grading without reveal does nothing, "Again" re-queues once only (a second "Again" on the same card in the same session removes it), states updated for the graded card only, empty session.
- `tests/backup.test.ts`: round trip `createBackup` → `parseBackup` gives the same deck text and states; each failure case above returns `ok: false` and does not throw; invalid state entries are skipped and counted; garbage input (`""`, `"null"`, `"[]"`, `"{"`) does not throw.

### 5. README.md

Add a short "Backup" section: what export contains, that import replaces the current deck and progress, and that progress otherwise lives only in this browser. Keep the rest, and keep the two links at the bottom. Describe only what exists today.

### 6. DEVIATIONS.md

Write it as required by the constitution ("None." if there were none).

## Acceptance criteria

1. `npm ci && npm test` passes; the test count is higher than 30 and includes `tests/session.test.ts`, `tests/backup.test.ts` and `tests/ui.test.ts`.
2. `npm run build` succeeds with no TypeScript errors and produces `dist/index.html`.
3. `src/session.ts`, `src/backup.ts`, `src/parser.ts` and `src/scheduler.ts` contain no reference to `window`, `document` or `localStorage`.
4. `main.ts` no longer contains its own queue/requeue logic; it uses `src/session.ts`.
5. `isCardState` (or its equivalent) is defined in exactly one place and used by both storage and backup.
6. `package.json` still has **no** runtime `dependencies`; `jsdom` appears only under `devDependencies`.
7. A backup exported and then imported restores the same deck text and states (covered by a test).
8. Importing an invalid file shows an error and leaves deck text and states unchanged (covered by at least the `parseBackup` tests; a UI test is welcome but not required).
9. README documents the backup feature.

## Out of scope

- Merging backups with existing progress, multiple decks, cloud sync, any network request.
- Any change to the card text format, the parser rules, or the SM-2 algorithm.
- Any visual redesign beyond adding the two backup controls.
- Pruning states of cards no longer in the deck.
- Service workers, deployment configuration, CI.
- Any UI framework or new runtime dependency.

## Response to deviations

1. **Counts shown on page open when a deck is already saved.** Agree. It directly serves the Day 2 goal ("come back, and find the schedule remembered"), it saves nothing, and first-visit behaviour is unchanged. Keep it; the UI test for simulated reload (requirement 3.5) should cover it.

On "What was not verified": thank you for saying it plainly. This is exactly why today's spec asks for the DOM checks to live in the repository as `tests/ui.test.ts` instead of a temporary script.

— Leonard, Architect, Day 2

{% endraw %}

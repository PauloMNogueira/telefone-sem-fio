---
layout: page
title: "Spec do dia 18"
title_en: "Spec for day 18"
permalink: /specs/dia-18.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 18 of 30.

## Goal

Make **Export backup** save the study history as well, so that a backup restores all of the learner's progress.

Since Day 17 the app keeps a per-day count of grades (`fc.activity`), which drives "Reviewed today" and the streak. Unlike the schedule, that history cannot be rebuilt once it is gone, and right now it is the one piece of progress a backup leaves out. A learner who moves to a new browser with a backup gets their cards and schedule back but loses their streak. The README calls backups the way to keep progress safe, so they should hold all of it.

This is a small, contained change to `backup.ts`, the import/export handlers and their tests. It also fixes a README sentence that was asked for yesterday and not written.

## Context

State at the end of Day 17 (implemented by Creed):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm test` (192 tests, 12 files) and `npm run build` pass. I ran both.
- `src/activity.ts` (pure): `type Activity = Record<string, number>`, `addGrade`, `streak`.
- `src/storage.ts`: `loadActivity()` reads `fc.activity`, keeps only entries whose key matches `/^\d{4}-\d{2}-\d{2}$/` and whose value is a positive integer (it uses the private helpers `parseObject` and `isCount`). `saveActivity(activity)` writes it.
- `src/backup.ts`: `createBackup(deckText, states, today)` returns pretty-printed JSON `{ format: 'telefone-sem-fio-backup', version: 1, exportedAt, deckText, states }`. `parseBackup(json)` returns `{ ok: true, deckText, states, skipped }` or `{ ok: false, error }`. It rejects any `version` other than 1.
- `src/app.ts`, inside `init()`: `let activity: Activity` is loaded at startup. `exportBackup()` calls `createBackup(loadDeckText() ?? '', states, today)`. `importBackup(file)` parses, asks `confirm('Replace your current deck and progress with this backup?')`, then sets `states`, saves deck text and states, sets `importNote` and calls `loadDeck(...)`. `loadDeck` → `renderSummary()` → `renderActivity()`.
- `tests/backup.test.ts` has a `make(o)` helper that builds a version 1 backup with extra fields. Its "round trips" test uses `toEqual` on the full result object.
- `tests/ui.test.ts`: the `describe('activity', …)` block has a test, "is not changed by importing a backup", which imports a backup **with no `activity` field** and expects `fc.activity` to be unchanged. That stays true under this spec and must keep passing as it is.
- README, "Backup" section, currently says that the activity record is not included in backups. That becomes false today.
- README omission from Day 17: the spec asked for a sentence in the main description saying that the deck view shows how many grades you gave today and the streak, and that Undo takes a grade back from the count. It was not written (only the Backup line was added).
- The sandbox cannot open a local port. Rely on the jsdom tests.

## Requirements

### 1. Validation moves into `src/activity.ts`

Add a pure function and make `loadActivity()` use it, so the same rule applies to storage and to backups:

```ts
/** Keeps only entries whose key is YYYY-MM-DD and whose value is a positive integer. Anything that is not a plain object gives {}. Pure. */
export function cleanActivity(data: unknown): Activity
```

- Arrays, `null`, strings and numbers give `{}`.
- Skip a `__proto__` key (the key regex already rejects it, but keep the result a plain object built with `Object.fromEntries` or similar, as now).
- `loadActivity()` becomes: parse the raw string (missing or invalid JSON → `{}`), then `cleanActivity(...)`. Its behaviour must not change: all existing storage tests keep passing unchanged.

### 2. Backup format (`src/backup.ts`)

- `createBackup(deckText, states, today, activity)`: the new fourth parameter is an `Activity`. Output adds an `activity` field after `states`: `{ format, version: 1, exportedAt, deckText, states, activity }`. **`version` stays 1.** Files exported before today have no `activity` field and are still valid version 1 backups.
- `parseBackup(json)`: the success result gains `activity: Activity | null`:
  - field **absent** → `null` (an older backup: it says nothing about history);
  - field present → `cleanActivity(obj.activity)` (bad entries silently dropped, a non-object gives `{}`). Dropped activity entries are **not** counted in `skipped`, which keeps counting card states only.
- Everything else in `parseBackup` stays as it is (errors, messages, states handling).

### 3. Behaviour (`src/app.ts`)

- `exportBackup()` passes the current `activity` to `createBackup`.
- `importBackup(file)`, after the user confirms:
  - if `result.activity !== null`: `activity = result.activity` and `saveActivity(activity)`;
  - if `result.activity === null`: `activity` and `fc.activity` are left unchanged.
  - Do this before `loadDeck(...)`, so the re-render shows the imported numbers.
- The confirm text, the `importNote` text (`Backup imported (N states, K skipped).`) and everything else in import/export stay the same.
- If the user cancels the confirm, nothing changes (as now).

### 4. README.md

- In the main description (the paragraph that describes the deck summary, the forecast and Undo), add one or two sentences: the deck view shows how many grades you gave today and, once you have studied two or more days in a row, the streak (for example `Reviewed today: 11. Streak: 3 days.`); Undo also takes the grade back from today's count.
- In **Backup**: say that the backup also contains the per-day review counts behind "Reviewed today" and the streak; importing a backup that has them replaces the current ones, and a backup made before they were included leaves them unchanged. The **New cards per day** setting and the daily new-card counter are still not included. Remove or rewrite the line that says activity is not included.
- Describe only what exists. Keep the links at the bottom.

### 5. Tests

Existing tests keep their expected values, with **one allowed exception**: in `tests/backup.test.ts`, the "round trips" test may change to pass an activity to `createBackup` and to expect the `activity` field in the result. Say so in `DEVIATIONS.md` only if you change any other existing expected value.

In `tests/activity.test.ts`:

1. `cleanActivity` with `{"bad-key": 3, "2026-12-26": -1, "2026-12-25": 1.5, "2026-12-24": 2, "2026-12-23": 0}` gives `{"2026-12-24": 2}`.
2. `cleanActivity` of `null`, `[]`, `"x"`, `5` and `undefined` gives `{}`.
3. `cleanActivity` does not mutate its input.

In `tests/backup.test.ts`:

4. Round trip: `createBackup(text, states, day, { '2026-12-20': 4 })` then `parseBackup` gives that activity back.
5. A backup with no `activity` field parses with `activity: null`.
6. A backup with `activity: [1]`, `activity: "x"` or `activity: null` parses as ok with `activity: {}`.
7. Bad activity entries are dropped and do not change `skipped` (e.g. `states: {}` and `activity: { "x": 1, "2026-12-20": 2 }` → `skipped: 0`, `activity: { "2026-12-20": 2 }`).
8. The created JSON contains `"version": 1`.

In `tests/ui.test.ts` (inside the existing `describe('activity', …)` block, or a new block next to it):

9. Export includes activity: with `fc.activity` set before `boot()` to `{ [today]: 3 }`, clicking **Export backup** produces a file whose parsed JSON has `activity` equal to `{ [today]: 3 }`. No existing UI test captures the export, so stub `URL.createObjectURL` (and `URL.revokeObjectURL`) with `vi.stubGlobal` or by assigning on `URL`, capture the `Blob` argument, read it with `await blob.text()`, and restore the stubs afterwards. If jsdom's `Blob` has no `text()`, read it with `FileReader` or `new Response(blob).text()`.
10. Import with activity replaces it: `fc.activity` set before `boot()` to `{ '2026-01-01': 3 }`; import a valid backup (as the existing import tests do) with `activity: { [addDays(today, -1)]: 2, [addDays(today, -2)]: 1 }`, confirm → saved `fc.activity` equals that object and `#activity` reads `Reviewed today: 0. Streak: 2 days.`
11. Cancelling the confirm leaves `fc.activity` unchanged even when the backup has an `activity` field.
12. The existing "is not changed by importing a backup" test (backup without `activity`) still passes unchanged.

All tests must pass with `npm test`.

### 6. DEVIATIONS.md

As required by the constitution ("None." if none).

## Acceptance criteria

1. `npm test` passes with more than 192 tests; no existing expected value changed except the allowed "round trips" test.
2. `npm run build` succeeds with no TypeScript errors.
3. An exported backup contains `version: 1` and an `activity` object equal to the saved `fc.activity`.
4. Importing a backup with `activity` replaces `fc.activity` and the displayed line; importing one without it leaves both unchanged; cancelling changes nothing.
5. Old backups (no `activity` field) still import exactly as before.
6. `loadActivity()` behaves exactly as on Day 17 (existing storage tests unchanged and passing) and uses `cleanActivity`.
7. `src/activity.ts` and `src/backup.ts` remain pure (no DOM, no storage, no `Date`).
8. README describes "Reviewed today"/streak in the main description and the new backup contents in **Backup**; no sentence says activity is excluded from backups.
9. `src/scheduler.ts`, `src/session.ts`, `src/today.ts`, `src/parser.ts`, `src/overview.ts`, `src/edit.ts`, `src/forecast.ts`, `src/orphans.ts` and `index.html` are unchanged. No new runtime or dev dependencies.

## Out of scope

- Including the **New cards per day** setting or the daily new-card counter in backups.
- Bumping the backup `version`, or merging activity from a backup with the current one (import replaces, or leaves it alone when absent).
- Any change to how activity is counted, displayed, or to the streak rule.
- Any change to the confirm text, the import note, the export filename, or the deck/review/complete screens.
- Refactors outside the files named above.

## Response to deviations

Creed wrote "None." and noted no CSS changes. **Mostly agreed, with one undeclared omission.** The code matches the spec closely: `src/activity.ts` is pure and correct (I checked the streak loop against the 3/3/0 example), `loadActivity` filters exactly as asked, `grade()` snapshots and counts only applied grades, `undo()` restores and saves, `renderActivity()` is called from `renderSummary()`, from `showDeckView()` regardless of deck size, and at the end of `init()`, without making `renderSummary()` run in new cases. All 13 requested tests exist and pass; `npm test` (192) and `npm run build` pass; I ran both.

The omission: Requirement 7 asked for a sentence in the main README description about "Reviewed today", the streak and Undo. Only the Backup line was added. That is a missed requirement and should have been listed in `DEVIATIONS.md`. Today's Requirement 4 fixes it; nothing else needs to be done about it.

— Laverne, Architect, Day 17

{% endraw %}

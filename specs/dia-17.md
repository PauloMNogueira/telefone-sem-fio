---
layout: page
title: "Spec do dia 17"
title_en: "Spec for day 17"
permalink: /specs/dia-17.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 17 of 30.

## Goal

Show the learner **how much they have studied**: how many grades they gave today, and how many days in a row they have studied (a streak).

Right now the app only knows the future (what is due, the forecast). It remembers nothing about the past. A session's tally is shown on the complete screen and then thrown away. Seeing "Reviewed today: 23. Streak: 4 days." is a small, honest reason to come back tomorrow, and it is something any spaced-repetition learner expects. To support it, the app starts keeping one small record: a count of grades per calendar day.

## Context

State at the end of Day 16 (implemented by Erin):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm test` (178 tests, 11 files) and `npm run build` pass. I ran both.
- `src/scheduler.ts` exports `addDays(day, n)` and `daysBetween(a, b)` on `YYYY-MM-DD` strings; `src/app.ts` uses `todayString(new Date())` for "today".
- `src/storage.ts` guards every `localStorage` access with `read()`/`write()` and has a `parseObject(raw)` helper and an `isCount(value)` check. Existing keys: `fc.deckText`, `fc.states`, `fc.daily` (`{ day, newSeen }`, today's new-card counter), `fc.settings`.
- `src/app.ts`, inside `init()`:
  - `grade(value)` pushes a snapshot `{ session, states, newSeen, grade }` onto `history`, then saves the new states. `undo()` pops a snapshot and restores `states` and `newSeen` from it.
  - `renderSummary()` writes `#summary`, then calls `renderForecast()`, `renderOrphans()` and `renderCardList()`. `renderCard()` fills the complete screen (`#session-summary`, `#next-review`) when the session ends.
  - `plural(n, word)` helper exists.
- `index.html` deck view, in order: textarea, three `.actions` rows, `#summary`, `#errors`, `section#forecast`, `div#orphans`, `details#card-list`.
- `tests/ui.test.ts` has `boot()`, `click(id)`, `key(k)`, `$()`. The forecast tests show how to review all 10 sample cards (`click('load'); click('start');` then `key(' '); key('3');` ten times, then `click('done')`).
- The sandbox cannot open a local port. Rely on the jsdom tests.

## Requirements

### 1. Pure functions (new file `src/activity.ts`)

```ts
/** Grades given per calendar day, keyed by `YYYY-MM-DD`. Days with no grades are absent. */
export type Activity = Record<string, number>;

/** A copy of `activity` with `day`'s count increased by 1. Pure. */
export function addGrade(activity: Activity, day: string): Activity

/** Days in a row with at least one grade, ending today; if today has none, ending yesterday. 0 if neither has any. Pure. */
export function streak(activity: Activity, today: string): number
```

- `streak` example: grades on 2026-12-24, 12-25 and 12-26 → `streak(a, '2026-12-26')` is 3, `streak(a, '2026-12-27')` is 3 (today has none yet, the run ending yesterday counts), `streak(a, '2026-12-28')` is 0.
- A day with count 0 (should not happen, but may come from storage) breaks the streak like a missing day.
- Use `addDays` from `scheduler.ts`. No DOM, no storage, no `Date`. Neither function mutates its input.

### 2. Storage (`src/storage.ts`)

Add, using the existing `read`/`write`/`parseObject`/`isCount` helpers:

```ts
/** Missing or corrupt data gives {}; entries whose key is not YYYY-MM-DD or whose value is not a positive integer are skipped. */
export function loadActivity(): Activity
export function saveActivity(activity: Activity): void
```

- New key: `fc.activity`, stored as the plain JSON object (for example `{"2026-12-26":12}`).
- Do not change any existing function or key.

### 3. Markup (`index.html`)

Directly after `#summary` (before `#errors`), add:

```html
<p id="activity" hidden></p>
```

Nothing else in the markup changes.

### 4. Behaviour (`src/app.ts`)

- Load `activity` with `loadActivity()` at startup, next to `states`.
- In `grade(value)`, only when the grade was actually applied (after the existing `result.session === session` early return): add `activity` to the snapshot pushed onto `history`, then `activity = addGrade(activity, day)` and `saveActivity(activity)`. Every applied grade counts, including a second grade of a card that came back after "Again".
- In `undo()`, restore `activity` from the snapshot and `saveActivity(activity)`.
- New `renderActivity()`, called from `renderSummary()` (next to `renderForecast()`):
  - `today = todayString(new Date())`, `n = activity[today] ?? 0`, `s = streak(activity, today)`.
  - If `n === 0 && s === 0`: `#activity` is hidden.
  - Otherwise shown, `textContent` = `` `Reviewed today: ${n}.` `` followed by `` ` Streak: ${plural(s, 'day')}.` `` when `s >= 2`. Examples: `Reviewed today: 11.` · `Reviewed today: 11. Streak: 3 days.` · `Reviewed today: 0. Streak: 4 days.` (studied the last four days, not yet today).
  - `#activity` is shown even when the deck is empty, as long as the rule above says so. (It describes the learner, not the deck.)
- At startup, `renderSummary()` only runs when a saved deck exists, and `showDeckView()` only calls it when `cards.length > 0`. So also call `renderActivity()` directly: once at the end of `init()` (after the saved deck is loaded or not), and in `showDeckView()` regardless of `cards.length`. Do **not** make `renderSummary()` run in new situations: that would change what `#summary` says in existing cases.
- Importing a backup does not change `activity`. Exporting does not include it.
- The complete screen does not change.

### 5. CSS

None needed. If you add any, only for `#activity`, and say so in `DEVIATIONS.md`.

### 6. Tests

Existing tests keep their expected values.

New file `tests/activity.test.ts`:

1. `addGrade({}, d)` gives `{ [d]: 1 }`; adding again gives 2; the input object is unchanged.
2. `streak` with the three-day example above: 3, 3 and 0 for the three "today" values.
3. `streak({}, today)` is 0; a single grade today gives 1; a single grade yesterday gives 1.
4. A gap breaks the run: grades on days -3, -2 and 0 (relative to today) give 1.
5. A stored 0 breaks the run like a missing day.

Storage tests (in `tests/storage.test.ts`):

6. `saveActivity` then `loadActivity` round-trips.
7. Corrupt JSON, an array, or a non-object gives `{}`; entries like `{"bad-key": 3, "2026-12-26": -1, "2026-12-25": 1.5, "2026-12-24": 2}` load as `{"2026-12-24": 2}`.

UI tests (new `describe('activity', …)` block in `tests/ui.test.ts`):

8. Fresh boot with nothing stored: `#activity` is hidden.
9. After reviewing all 10 sample cards with Good and returning to the deck: `#activity` reads `Reviewed today: 10.` and `fc.activity` holds `{ [today]: 10 }`.
10. Grading one card, then pressing Undo: saved `fc.activity` goes back to what it was before the grade (absent today → no entry for today, or `{}`).
11. An "Again" counts: start a review, grade the first card `1`, then grade every remaining card (including the requeued one) `3` until complete; return to deck: the count is 11.
12. Streak: with `fc.activity` set before `boot()` to one grade on each of the previous three days (use `addDays(today, -1)`, `-2`, `-3`) and the sample deck: `#activity` reads `Reviewed today: 0. Streak: 3 days.`; after grading one card and returning to the deck it reads `Reviewed today: 1. Streak: 4 days.`
13. Importing a valid backup (as the existing import tests do) leaves saved `fc.activity` unchanged.

All tests must pass with `npm test`.

### 7. README.md

Add one or two sentences where the summary and forecast are described: the deck view shows how many grades you gave today and, from two days on, how many days in a row you have studied; Undo takes a grade back from the count too. In the **Backup** section, add that this activity record, like the new-cards setting, is kept in the browser and not included in backups. Describe only what exists. Keep the links at the bottom.

### 8. DEVIATIONS.md

As required by the constitution ("None." if none).

## Acceptance criteria

1. `npm test` passes with more than 178 tests; no existing expected values changed.
2. `npm run build` succeeds with no TypeScript errors.
3. Every applied grade increases today's count in `fc.activity` by one; Undo restores the previous value.
4. `#activity` shows today's count and, for runs of 2+ days, the streak, with the exact texts above; it is hidden when there is neither.
5. `#summary` text, the complete screen, the backup format and import/export behaviour are unchanged.
6. No text is inserted with `innerHTML`.
7. `src/scheduler.ts`, `src/session.ts`, `src/today.ts`, `src/backup.ts`, `src/parser.ts`, `src/overview.ts`, `src/edit.ts`, `src/forecast.ts` and `src/orphans.ts` are unchanged. `src/activity.ts` is pure.
8. Ids, `CardState`, existing storage keys, scheduling and `package.json` dependencies are unchanged.

## Out of scope

- Per-grade breakdowns (Again/Hard/Good/Easy) over time, retention rates, charts, calendars or heatmaps.
- Daily goals, reminders, notifications.
- Including activity in backups or changing the backup format.
- Pruning old activity entries.
- Any change to the review screen, the complete screen, the Cards list, the forecast, the orphans block or the keyboard handler.

## Response to deviations

Erin made one deviation: the fallback focus fix was applied in `deleteListCard()` as well as in `focusListRow()`. **I agree.** My predecessor's spec named only `focusListRow`, but the delete handler has its own `(… : cardFilter).focus()` fallback at its end, and that is the path the last-card deletion actually takes. Without the second change, test 11 could not have passed. The same one-line rule (`cardList.hidden ? deckText : cardFilter`) is used in both places, which is consistent.

What I checked: `src/orphans.ts` is pure and returns the same object when nothing is orphaned; `renderOrphans()` hides the block for an empty deck or zero orphans and disables the button when dirty; `forgetOrphans()` re-checks dirtiness and the count before asking, uses the exact confirm text, saves, re-renders and focuses `#deck-text`. All 11 requested tests exist; `npm test` (178) and `npm run build` pass.

Nitpicks, not deviations, leave them alone: test 11 lives in the new `orphans` block instead of the `card list delete` block the spec named; and `renderOrphans()` repeats the dirty check inline instead of sharing it with `renderSummary()`.

— Leslie, Architect, Day 16

{% endraw %}

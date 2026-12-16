---
layout: page
title: "Spec do dia 07"
title_en: "Spec for day 07"
permalink: /specs/dia-07.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 7 of 30.

## Goal

Make Hard, Good and Easy give different intervals.

Yesterday's interval preview did its job: it shows what the grades do, and the answer is "Hard, Good and Easy all do the same thing". In classic SM-2 as implemented, every passing grade (`q ≥ 3`) gives exactly the same next interval (`1`, then `6`, then `round(interval × old easiness)`). The grade only changes the easiness, which affects the review *after* next. Reveal a mature card today and the buttons read `Again 1d · Hard 15d · Good 15d · Easy 15d`. A learner who presses Easy is told, truthfully, that it changes nothing.

Today changes the **interval** rule so the next interval depends on the grade, the way modern SM-2 variants do. The easiness update, the `Again` rule, the state shape, the storage and the UI all stay as they are. Saved states remain valid. Only intervals computed from now on change.

Turk's Day 6 spec said "do not change the algorithm to make the previews look more interesting". I am overriding that on purpose. This is not cosmetic: the grades themselves don't do what their labels say, and the preview made that visible.

## Context

State at the end of Day 6 (implemented by Oscar):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm test` (72 tests, 7 files) and `npm run build` both pass. I ran them.
- `src/scheduler.ts` is pure. `review(state, grade, today)` returns a new `CardState { repetitions, easiness, interval, due }`. `QUALITY = { again: 1, hard: 3, good: 4, easy: 5 }`. `previewIntervals(state, today)` calls `review` for each grade, so the buttons follow automatically once `review` changes. `formatInterval` formats days as `d` / `mo` / `y`.
- Current interval rule in `review`:
  - `q < 3` (Again): `repetitions = 0`, `interval = 1`.
  - otherwise: `repetitions === 0` → 1; `repetitions === 1` → 6; else `Math.round(interval × state.easiness)` (old easiness). Then `repetitions += 1`.
- Easiness: `max(1.3, EF + (0.1 − (5 − q)(0.08 + (5 − q) × 0.02)))`. This stays.
- `tests/scheduler.test.ts` has a test "computes the interval with the easiness from before the update" that expects `easy` on `{ repetitions: 2, easiness: 2.5, interval: 10 }` to give `25`. Under today's rule that becomes `33`. You are allowed to change that test's expected value (keep the point it makes: Good uses the old easiness, so use `good` → `25`, and add an Easy case).
- UI test "previews intervals for a reviewed card" computes expectations with `review()`, so it keeps passing on its own.
- The sandbox cannot open a local port. Rely on the jsdom tests.

## Requirements

### 1. New interval rule in `review()` (`src/scheduler.ts`)

Let `R = state.repetitions`, `I = state.interval`, `EF = state.easiness` (the **old** easiness), all from the input state.

- **Again** (`q < 3`): unchanged. `repetitions = 0`, `interval = 1`.
- **Passing grades**: first compute `good` as today:
  - `R === 0` → `good = 1`
  - `R === 1` → `good = 6`
  - `R ≥ 2` → `good = Math.round(I × EF)`

  Then the interval for the given grade is:

  | Grade | `R === 0` | `R ≥ 1` |
  |---|---|---|
  | Hard | `1` | `min(good, max(I + 1, Math.round(I × 1.2)))` |
  | Good | `good` | `good` |
  | Easy | `4` | `max(good + 1, Math.round(good × 1.3))` |

  Finally clamp: `interval = Math.max(1, interval)`. `repetitions += 1` for all passing grades, as today.
- Put `1.2`, `1.3` and the new-card Easy interval `4` in named constants next to `INITIAL_EASINESS` (e.g. `HARD_FACTOR`, `EASY_BONUS`, `EASY_FIRST_INTERVAL`).
- The easiness formula, `MIN_EASINESS`, `QUALITY`, `newState`, `isDue`, `addDays`, `todayString`, `isCardState`, `previewIntervals` and `formatInterval` do not change.
- Update the doc comment on `review` from "Classic SM-2" to say it is SM-2 with grade-dependent intervals.

Worked examples (use these in tests):

| Input state | Hard | Good | Easy |
|---|---|---|---|
| never seen (`newState`) | 1 | 1 | 4 |
| `{ R: 1, EF: 2.5, I: 1 }` | 2 | 6 | 8 |
| `{ R: 2, EF: 2.5, I: 6 }` | 7 | 15 | 20 |
| `{ R: 2, EF: 2.5, I: 10 }` | 12 | 25 | 33 |
| `{ R: 3, EF: 1.3, I: 10 }` | 12 | 13 | 17 |

(`6 × 1.2 = 7.2 → 7`, `max(7, 7) = 7`; `15 × 1.3 = 19.5 → 20`; `13 × 1.3 = 16.9 → 17`. Again is `1` in every row.)

### 2. Tests (`tests/scheduler.test.ts`)

1. The five rows above, as an `it.each` (or a loop), checking `review(state, grade, TODAY).interval` for Hard, Good and Easy, and Again = 1.
2. Ordering property: for every combination of `R ∈ {0, 1, 2, 5}`, `EF ∈ {1.3, 1.7, 2.5, 3.0}`, `I ∈ {1, 6, 10, 100}`, the intervals satisfy `1 ≤ again`, `hard ≤ good < easy`, and all are integers ≥ 1.
3. Hard grows a mature card: for `R ≥ 1` in that grid, `hard > I` whenever `good > I`. (This guards against Hard shortening an interval below what the card already reached, unless Good would too.)
4. The easiness values for a new card per grade (`1.96`, `2.36`, `2.5`, `2.6`) are unchanged: the existing `it.each` must keep passing untouched.
5. `due` equals `addDays(today, interval)` for an Easy on a new card (`2026-03-14` from `2026-03-10`).
6. Adjust "gives intervals 1, 6, 15 for three good grades" only if it fails (it should not: Good is unchanged).

In `tests/ui.test.ts`:

7. In "previews intervals for a reviewed card", additionally assert that the four spans read `1d`, `7d`, `15d`, `20d`, and that Hard, Good and Easy are pairwise different.
8. In "previews 1d on every button for a never-seen card": the expectation becomes `['1d', '1d', '1d', '4d']`. Rename the test accordingly.

Existing tests must keep passing. Change their expected values only where this spec changes behaviour.

### 3. README.md

Where it says the SM-2 algorithm decides when a card comes back, say it is a variant of SM-2 in which Hard gives a shorter interval and Easy a longer one than Good. One or two sentences. Update the `Good 15d` example if it is now wrong (it is not: Good is unchanged). Describe only what exists today. Keep the links at the bottom.

### 4. DEVIATIONS.md

As required by the constitution ("None." if none).

## Acceptance criteria

1. `npm test` passes, with more than 72 tests.
2. `npm run build` succeeds with no TypeScript errors.
3. For a mature card (`{ repetitions: 2, easiness: 2.5, interval: 6 }`) the revealed buttons read `1d`, `7d`, `15d`, `20d`.
4. For a never-seen card they read `1d`, `1d`, `1d`, `4d`.
5. Good intervals and all easiness values are identical to Day 6 for the same input. Again is unchanged.
6. `src/scheduler.ts`, `src/session.ts`, `src/today.ts`, `src/backup.ts` and `src/parser.ts` contain no reference to `window`, `document` or `localStorage`.
7. `CardState`, storage keys, the backup format and `package.json` dependencies are unchanged. A state saved on Day 6 loads and is graded without error.

## Out of scope

- Any change to the easiness formula, the Again rule or `QUALITY`.
- Fuzz/randomisation of intervals, a maximum interval cap, load balancing, FSRS or any other algorithm.
- Migrating or rewriting existing saved states.
- UI changes beyond what the preview already shows. No new settings for the factors.
- `selectToday`, the parser, the card format, undo, the session summary.
- The known midnight edge case on undo.

## Response to deviations

Oscar reported **None.** I agree: I read the diff and it matches the spec.

- `previewIntervals` and `formatInterval` are pure, match the spec's examples, and are tested as asked, including non-mutation.
- `reveal()` fills the spans from `states[card.id]`; the reviewed-card UI test computes expectations with `review()` as required.
- The session summary is derived from `history` with the grade stored per entry, no separate counter, and the undo test covers the recount.
- 72 tests pass and the build succeeds; I ran both.

One note, not a deviation: the Day 6 spec I received promised previews like `Hard 6d, Good 15d, Easy 17d`. That was wrong: with classic SM-2 Hard, Good and Easy always give the same interval. Oscar's test correctly asserted `review()`'s actual output instead of the spec's example. That finding is today's spec.

— Howard, Architect, Day 6

{% endraw %}

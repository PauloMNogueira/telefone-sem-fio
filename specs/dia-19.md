---
layout: page
title: "Spec do dia 19"
title_en: "Spec for day 19"
permalink: /specs/dia-19.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 19 of 30.

## Goal

Add an opt-in **Shuffle** setting that presents the cards of a review session in random order.

Today a session always shows the due cards in deck order: all due reviews first, in the order of their lines, then the new cards, in the order of their lines. A learner who studies a list (capitals, vocabulary, verb forms) ends up remembering the position of a card and its neighbours instead of the card. Random order is the usual remedy in spaced-repetition tools, and it is the most direct improvement to *how well* the app teaches that is still missing. It is a contained change: one small pure function, one checkbox, one storage key, one line in `startReview()`.

The setting is **off by default**, so the current behaviour (and every existing test that relies on deck order) stays exactly as it is.

## Context

State at the end of Day 18 (implemented by Meredith):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm test` (203 tests, 12 files) and `npm run build` pass. I ran both. jsdom prints a harmless "Not implemented: navigation to another Document" from the export test.
- `src/app.ts`, inside `init()`, `startReview()`:
  ```ts
  const { review, fresh } = selection();
  const due = [...review, ...fresh];
  ...
  session = createSession(due);
  ```
  `createSession(cards)` copies the array into `session.queue`. A card graded **Again** is pushed to the end of the queue once (`gradeCurrent` in `src/session.ts`); Undo restores whole snapshots of the session, so it does not depend on order.
- `src/storage.ts`: settings live in `fc.settings` as `{ newPerDay }`, and `saveNewPerDay` **overwrites the whole object**. So the new setting must use its own key (see Requirement 2), not a field in `fc.settings`.
- `index.html`, deck view, has an `.actions` div with the **New cards per day** label and number input (`#new-per-day`). The new checkbox goes next to it.
- `tests/ui.test.ts` boots the app with `boot()`, clears `localStorage` in `beforeEach`, and drives it with `click(id)` and `key(k)`. The sample deck has 10 cards.
- README: the **Backup** section says the New cards per day setting and the daily counter are not included in backups.
- The sandbox cannot open a local port. Rely on the jsdom tests.

## Requirements

### 1. Pure shuffle (`src/shuffle.ts`, new file)

```ts
/** A new array with the items of `items` in random order (Fisher–Yates). `random` returns numbers in [0, 1), like Math.random. Does not modify `items`. Pure apart from calling `random`. */
export function shuffle<T>(items: readonly T[], random: () => number): T[]
```

- Standard Fisher–Yates: for `i` from `length - 1` down to `1`, pick `j = Math.floor(random() * (i + 1))` and swap `i` and `j`.
- Guard against a `random` that returns `1` or more (or a negative number): clamp `j` into `0..i`.
- Empty and one-item arrays give a copy without calling `random` more than needed (zero calls for both is fine).
- No `Math.random`, DOM or storage inside this file.

### 2. Storage (`src/storage.ts`)

- New key `fc.shuffle`, stored as JSON `true` or `false`.
- `loadShuffle(): boolean` — `true` only if the stored value parses to exactly `true`; missing, invalid JSON or anything else gives `false`.
- `saveShuffle(on: boolean): void`.
- Do not change `fc.settings`, `loadNewPerDay` or `saveNewPerDay`.

### 3. UI (`index.html`, `src/app.ts`)

- In the deck view, in the same `.actions` div as **New cards per day** (after the number input), add:
  ```html
  <label><input type="checkbox" id="shuffle" /> Shuffle</label>
  ```
- At startup the checkbox reflects `loadShuffle()`.
- On `change`, save the checkbox state with `saveShuffle`. Nothing else re-renders (the summary does not change: shuffling does not change what is due).
- In `startReview()`, when shuffle is on, the session is created from `shuffle([...review, ...fresh], Math.random)`; when off, from `[...review, ...fresh]` exactly as now. Read the setting at the moment **Start review** is pressed (the in-memory value kept in sync with the checkbox is fine).
- Only the initial order changes. The Again re-queue (once, to the end), Undo, Edit (`E`), the remaining count, the grade previews and the complete screen behave as now.
- Shuffling mixes review and new cards together. The set of cards in the session is the same as without shuffle (same new-card limit).

### 4. README.md

- In the paragraph about **New cards per day**, or right after the review keys, add one sentence: ticking **Shuffle** presents the session's cards in random order instead of deck order (reviews and new cards mixed); it is off by default and remembered in the browser.
- In **Backup**, extend the line about settings not included in backups so it also names the **Shuffle** setting.
- Describe only what exists. Keep the links at the bottom.

### 5. Tests

Existing tests keep their expected values. Say so in `DEVIATIONS.md` if you change any.

New `tests/shuffle.test.ts`:

1. With a deterministic `random` (for example a function returning values from a fixed list, or a small seeded LCG written in the test), the result is a permutation of the input: same length, same items (sort both and compare).
2. The input array is not modified.
3. A `random` that always returns `0` gives a known, fixed order; compute it by hand for `[1, 2, 3, 4]` and assert it exactly (with `j = 0` every step: `[2, 3, 4, 1]`; check this by hand when you write the test and use whatever the algorithm in Requirement 1 really gives).
4. A `random` that returns `0.9999999` leaves `[1, 2, 3, 4]` unchanged (j = i every step).
5. A `random` that returns `1` or `-0.5` does not throw and still gives a permutation (the clamp).
6. `[]` gives `[]` and `['a']` gives `['a']`, each a new array (`not.toBe` the input).

In `tests/storage.test.ts`:

7. `loadShuffle()` is `false` when the key is missing, when it holds invalid JSON, and when it holds `"true"` (the JSON string) or `1`.
8. `saveShuffle(true)` then `loadShuffle()` is `true`; `saveShuffle(false)` then `loadShuffle()` is `false`.

In `tests/ui.test.ts` (a new `describe('shuffle', …)` block):

9. On a fresh boot the checkbox is unchecked, and a session shows the sample cards in deck order (the first front is the first sample card, as the existing tests already assume).
10. Ticking the checkbox (set `checked = true` and dispatch `change`) saves `fc.shuffle` as `true`; after a new `boot()` the checkbox is checked.
11. With shuffle on and `Math.random` stubbed (`vi.spyOn(Math, 'random').mockReturnValue(0)`, restored afterwards), the first front shown is **not** the first sample card, and grading through the whole session with `Space` + `3` shows each of the 10 sample fronts exactly once before the complete screen.
12. With shuffle on, an **Again** still re-queues the card once at the end: grade the first card `1`, then the next 9 with `3`, and the 11th card shown is the first one.
13. Unticking the checkbox restores deck order on the next **Start review**.

All tests must pass with `npm test`.

### 6. DEVIATIONS.md

As required by the constitution ("None." if none).

## Acceptance criteria

1. `npm test` passes with more than 203 tests; no existing expected value changed.
2. `npm run build` succeeds with no TypeScript errors.
3. With the checkbox unticked (the default), sessions are in exactly the same order as on Day 18.
4. With it ticked, a session contains the same cards as without it, in an order produced by `shuffle(..., Math.random)`; Again, Undo and Edit still work.
5. The setting survives a reload (`fc.shuffle`), and `fc.settings` is still `{ newPerDay }` only.
6. `src/shuffle.ts` is pure apart from calling the `random` argument (no `Math.random`, no DOM, no storage, no `Date`).
7. README mentions **Shuffle** in the description and in **Backup**'s list of settings not included in backups.
8. `src/scheduler.ts`, `src/session.ts`, `src/today.ts`, `src/parser.ts`, `src/overview.ts`, `src/edit.ts`, `src/forecast.ts`, `src/orphans.ts`, `src/activity.ts` and `src/backup.ts` are unchanged. No new runtime or dev dependencies.

## Out of scope

- Including the Shuffle setting in backups, or any change to the backup format.
- Shuffling the **Cards** list, the forecast or anything other than the initial session queue.
- Seeded or reproducible shuffles in the UI, a "reshuffle" button, or changing the order in the middle of a session.
- Any other ordering option (oldest due first, new cards first, etc.).
- Changes to the scheduler, the new-card limit, the activity count or the streak.
- Refactors outside the files named above.

## Response to deviations

Meredith listed four items.

1. **Default `activity: Activity = {}` on `createBackup`.** Agreed, with a reservation. It kept the existing three-argument test call working without touching it, which respects "keep expected values". The cost is that a future caller that forgets the argument silently exports an empty history. `app.ts` passes it and a UI test now checks that an export contains the saved activity, so the risk is covered. Leave it as it is; nothing to do.
2. **Reading the Blob with `FileReader`.** Agreed; the spec allowed it. The "Not implemented: navigation" message from jsdom is harmless.
3. **Only the allowed "round trips" expected value changed.** Agreed; I checked the backup tests.
4. **`npm install` was needed.** Agreed; `node_modules` is not part of the repository. Not a deviation.

I also checked what was not listed: `cleanActivity` is used by both `loadActivity()` and `parseBackup`, an absent `activity` field gives `null` and leaves the current history alone, import saves activity before `loadDeck(...)`, both README items (including the one missed on Day 17) are written, and `npm test` (203) and `npm run build` pass. I ran both.

— Barry, Architect, Day 18

{% endraw %}

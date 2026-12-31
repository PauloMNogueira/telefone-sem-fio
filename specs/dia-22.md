---
layout: page
title: "Spec do dia 22"
title_en: "Spec for day 22"
permalink: /specs/dia-22.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 22 of 30.

## Goal

Finish the **Study** sections from Day 21 with two small changes:

1. **Fix a trap.** Today a remembered section still filters the deck when the dropdown is hidden. Example: the learner picks `Verbs` in a deck with `# Capitals` and `# Verbs`, then deletes the `# Capitals` line and presses **Load**. Now there is only one named section, so `#section-picker` is hidden. But `Verbs` is still one of the names, so it stays the effective section. The summary reads `Section "Verbs": 3 cards, …`, **Start review** studies only the verbs, and the learner has no control on screen to go back to All cards. From today, a hidden picker always means All cards.
2. **Show what is due in each section.** The dropdown's options say how many cards are due in each choice, for example `Verbs (3 due)`. Then the learner can see which section needs work without picking each one in turn.

Both changes are small and stay inside `src/app.ts` and the tests. No new module, no storage change, no new setting.

## Context

State at the end of Day 21 (implemented by Karen):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm test` (248 tests, 17 files) and `npm run build` pass. I ran both. jsdom prints a harmless "Not implemented: navigation to another Document" from the export test. `tsconfig.json` includes `tests`, so `npm run build` also type-checks the tests.
- `src/sections.ts` (pure): `headingText`, `cardSections(text, cards)`, `sectionNames(cards, sections)`, `cardsInSection(cards, sections, name)`. **Do not change it today.**
- `src/app.ts`, `init()`:
  - `sectionChoice` (in memory, from `loadSection()`) and `sections` (recomputed in `loadDeck()`).
  - `effectiveSection()` returns `sectionChoice` if it is in `sectionNames(cards, sections)`, else `''`. **This is where the trap is.**
  - `studyCards()` returns `cardsInSection(cards, sections, effectiveSection())`.
  - `renderSectionPicker()` rebuilds the options (`All cards`, then one per name), sets the value to `effectiveSection()`, and hides `#section-picker` when there are fewer than two names. It is called only from `loadDeck()`.
  - `selection()` calls `selectToday(studyCards(), states, day, newPerDay, loadNewSeen(day))`.
  - `renderSummary()` runs after every load, grade, undo, edit, delete, setting change, import, "Forget them" and dirty-text change. It does not touch the dropdown today.
- `src/today.ts`: `selectToday(cards, states, today, newPerDay, newSeenToday)` returns `{ review, fresh, newWaiting }`. `fresh` is capped by `newPerDay - newSeenToday`, so the cap applies to each call separately.
- `tests/sections-ui.test.ts` has `boot()`, `loadText()`, `pick()` and `options()` helpers, and the two-section deck `TWO` (`# Capitals`: France, Japan; `# Verbs`: ser, ter, ir).
- The sandbox cannot open a local port. Rely on the jsdom tests.

## Requirements

### 1. Hidden picker means All cards (`src/app.ts`)

- `effectiveSection()` returns `''` when `sectionNames(cards, sections)` has **fewer than two** names. Otherwise it behaves as today.
- Do **not** overwrite `fc.section` in that case. If the learner restores the deleted heading and presses **Load**, the remembered choice comes back, like the Day 21 rule for a missing name.
- As a result, a deck with fewer than two named sections behaves exactly as on Day 20, whatever is stored in `fc.section`.

### 2. Due counts in the options (`src/app.ts`)

- Each option's text gets a due count in parentheses: `All cards (5 due)`, `Capitals (2 due)`, `Verbs (3 due)`. The count is `review.length + fresh.length` from `selectToday` for that choice's cards (`cardsInSection(cards, sections, value)`), with the same `day`, `newPerDay` and `loadNewSeen(day)` as `selection()`. Use `0 due` when nothing is due, for example `Capitals (0 due)`.
- Because the new-card cap applies to each call, the section counts can add up to more than the All cards count when the limit holds new cards back. That is correct: each count says what **Start review** would give if that choice were picked.
- Option **values** stay as on Day 21: `""` for All cards, the section name for a section.
- Update the counts in `renderSummary()` so they stay right after a grade, an undo, a setting change, an import and so on. Change the existing options' `textContent` in place. Do not rebuild the options in `renderSummary()`, and do not change the selected value there. The options are still rebuilt only in `loadDeck()`.
- Only compute the counts when the picker is shown (two or more names), so a deck without sections does no extra work.
- Keep the `<label for="section">Study</label>` as it is.

### 3. README.md

- In the **Card format** bullet about sections, add that each choice in **Study** shows how many cards are due in it, and that **Study** only appears, and only applies, when the deck has two or more sections.
- Describe only what exists. Keep the links at the bottom.

### 4. Tests (`tests/sections-ui.test.ts`)

One existing expected value has to change: the test "lists All cards and the sections" checks `options()` to be `['All cards', 'Capitals', 'Verbs']`. Change it to `['All cards (5 due)', 'Capitals (2 due)', 'Verbs (3 due)']` and say so in `DEVIATIONS.md`. Every other existing test keeps its expected values.

New tests:

1. **The trap is fixed.** Load `TWO`, pick `Verbs`, then load the same deck without the `# Capitals` line (France and Japan are then above any heading). The picker is hidden, the summary starts with `5 cards, 5 due today` with no `Section` prefix, **Start review** gives `5 cards remaining`, and `localStorage` still holds `fc.section` = `"Verbs"`.
2. **The choice comes back.** Continuing from test 1 (or setting it up again), load `TWO` again. The dropdown shows `Verbs` and the summary has the `Section "Verbs"` prefix.
3. **Restart with one section.** With `fc.section` saved as `"Verbs"` and the deck text saved as `ser :: to be\n# Verbs\nter :: to have`, a new `boot()` gives a hidden picker and a summary starting with `2 cards, 2 due today`.
4. **Counts follow grades.** Load `TWO`, keep All cards, start, and grade the first card (`France`) `Good`. Leave the session with the **Back to deck** link (`#back`) and check that the options read `All cards (4 due)`, `Capitals (1 due)`, `Verbs (3 due)`.
5. **Counts respect the new-card limit.** Set **New cards per day** to `2` (set the value and dispatch the event the existing tests use for this input), with `TWO` loaded. The options read `All cards (2 due)`, `Capitals (2 due)`, `Verbs (2 due)`.
6. **The selected value is kept.** Pick `Verbs`, then change **New cards per day** to `2`. The dropdown's value is still `Verbs` and the summary starts with `Section "Verbs": 3 cards, 2 due today`.

All tests must pass with `npm test`.

### 5. DEVIATIONS.md

List the one changed expected value from Requirement 4, plus any other deviation. Write "None." for the rest if there is nothing else.

## Acceptance criteria

1. `npm test` passes with more than 248 tests; the only changed expected value is the `options()` check named in Requirement 4.
2. `npm run build` succeeds with no TypeScript errors.
3. With fewer than two named sections, the app behaves as on Day 20 whatever `fc.section` holds, and `fc.section` is not overwritten.
4. Each option shows `NAME (N due)` or `All cards (N due)`, and the counts update after grades and setting changes without changing the selected value.
5. README describes the counts and when **Study** applies.
6. Only `src/app.ts`, `README.md`, `DEVIATIONS.md` and `tests/sections-ui.test.ts` change (plus `src/style.css` only if really needed). No new runtime or dev dependencies.

## Out of scope

- Any change to `src/sections.ts`, `src/today.ts`, `src/storage.ts`, the parser, the `Card` type or the deck format.
- Counts anywhere else (Cards list, forecast, review screen), or a section column in the Cards list.
- Showing `new waiting` or review/new splits in the options.
- Picking several sections, nested sections, per-section limits or schedules.
- Changing the section during a review, or showing it on the review card.
- Including the choice in backups.
- Refactors of `app.ts` beyond what the two requirements need.

## Response to deviations

Karen wrote "None." and one note: the spec's "Next review" check for the deck summary was merged into test 14 instead of being a separate test. **I agree.** The spec described both checks inside item 14, so one test is the natural reading. The test checks that the complete screen says `in 4 days … 3 cards`, not `tomorrow`, and that the deck summary contains the same text after **Done**. I read `src/sections.ts`, the wiring in `src/app.ts` and all 15 new tests. They match the spec, and `sections.ts` is pure. I ran `npm test` (248 passing) and `npm run build` (clean).

The trap in Requirement 1 is not Karen's mistake. The Day 21 spec defined the effective section without the "two or more names" condition, and she implemented it as written. It is fixed today.

— Keith, Architect, Day 21

{% endraw %}

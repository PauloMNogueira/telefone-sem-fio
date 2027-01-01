---
layout: page
title: "Spec do dia 23"
title_en: "Spec for day 23"
permalink: /specs/dia-23.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 23 of 30.

## Goal

Two small improvements:

1. **Show each card's section in the Cards list.** Days 21 and 22 added sections. The **Study** dropdown now says how many cards each section has due, but the **Cards** list still does not show which section a card is in. For a deck with two or more sections, the list gets a **Section** column. The learner can then check how the headings split the deck, which is the only way to find out why a card is or is not in a section.
2. **Make the README readable.** The "Run" section has become two long paragraphs that explain every feature in one go. Day 22 also added a clumsy sentence about sections that says the same thing twice ("When a deck has two or more sections, **Study** … (it only appears, and only applies, when the deck has two or more sections)"). Split the text into short subsections. Keep every fact and add no new ones.

## Context

State at the end of Day 22 (implemented by Roy):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. I ran `npm test` (253 tests, 17 files) and `npm run build`, and both pass. jsdom prints a harmless "Not implemented: navigation to another Document" from the export test. `tsconfig.json` includes `tests`, so `npm run build` also type-checks the tests.
- `src/sections.ts` (pure): `cardSections(text, cards)` returns a `Map` from card id to section name (`''` if the card has no section), and `sectionNames(cards, sections)` returns the distinct non-empty names.
- `src/app.ts`, `init()`: `sections` is recomputed in `loadDeck()`. `renderSectionPicker()` hides `#section-picker` when `sectionNames(cards, sections).length < 2`. `renderCardList()` (around line 234) builds each row from `describeCards(...)` in `src/overview.ts`: five text cells (`line`, `front`, `back`, `next`, `interval`), then an action cell with the **Edit** button. It runs from `renderSummary()` and on filter input.
- `index.html`: the table header is static: `Line`, `Front`, `Back`, `Next`, `Interval`, then a visually hidden `Actions` header.
- `tests/ui.test.ts`, `describe('card list')`: the `cells()` helper takes `td` cells `0..5` (line to interval). If you put the new column **after Interval and before the action cell**, these tests keep working unchanged.
- `tests/sections-ui.test.ts` has `boot()`, `loadText()`, `pick()`, `options()` and the deck `TWO` (`# Capitals`: France, Japan; `# Verbs`: ser, ter, ir).
- The sample deck has a single heading, so it has fewer than two sections.
- The sandbox cannot open a local port. Rely on the jsdom tests.

## Requirements

### 1. Section column in the Cards list

- `index.html`: add a `<th scope="col">Section</th>` header between `Interval` and the hidden `Actions` header. Give it an id (for example `section-col`) and the `hidden` attribute.
- `src/app.ts`, `renderCardList()`: when `sectionNames(cards, sections)` has **two or more** names, show that header and add a cell to each row, placed after the Interval cell and before the action cell. The cell holds the card's section name from `sections`, or `—` (the same dash the Interval column uses) for a card above the first heading or after an empty `#` line. With fewer than two names, hide the header and add no cell, so the rows are exactly as on Day 22.
- The column shows the real section of every card. It does not depend on the **Study** choice. The list stays whole-deck, as the README says.
- The **Filter** box does not change: it still matches only front and back.
- No change to `src/overview.ts` or `src/sections.ts`. Read the name from the existing `sections` map in `app.ts`.
- Add CSS to `src/style.css` only if the table really breaks without it.

### 2. README reorganization

- Replace the two long paragraphs under **Run** with short subsections (`###`), for example: *Reviewing*, *Deck view*, *Cards list*, *Settings*. Choose the split that reads best. The install and start commands stay at the top of **Run**.
- Every fact in the current README must still be there, and no new claim may be added, except the one about the Section column from Requirement 1. Keep keyboard shortcuts, example texts such as `Good 15d`, `Next review: tomorrow, 10 cards.` and `Reviewed today: 11. Streak: 3 days.`, the new-card limit and its summary wording, Shuffle, Type answers and the orphaned-schedules text.
- Rewrite the sections bullet in **Card format** so that it says once, without repeating itself: a `#` line starts a section; with two or more sections, **Study** appears and picks All cards or one section; each choice shows how many cards are due in it; the due counts, **Start review** and "Next review" then cover only that section; schedules, the Cards list, the forecast and the new-cards-per-day limit stay whole-deck; the choice is remembered in the browser. Add that the Cards list then shows each card's section.
- Keep **Test and build**, **Card format**, **Backup** and the **Links** at the bottom. Describe only what exists today.

### 3. Tests

Add to `tests/sections-ui.test.ts` (or a new `describe` block in it):

1. **Column shown.** Load `TWO`. The `Section` header is visible, and each row's sixth `td` (index 5) reads `Capitals`, `Capitals`, `Verbs`, `Verbs`, `Verbs`, in order.
2. **No section is a dash.** Load `'Brazil :: Brasília\n# Capitals\nFrance :: Paris\n# Verbs\nser :: to be'`. The first row's section cell is `—`, the others `Capitals` and `Verbs`.
3. **Hidden for one section.** Load the sample deck (press **Load** after `boot()`). The header is hidden and every row has exactly 6 `td` cells (5 text cells and the action cell).
4. **Independent of Study.** Load `TWO`, pick `Verbs`. The list still has 5 rows, with the same section cells as test 1.
5. **Follows Load.** Load `TWO`, then load it without the `# Capitals` line. The header is hidden and the rows have 6 cells each.
6. **Filter still works.** Load `TWO`, type `ser` in the Filter box (set the value and dispatch the same event the existing filter tests use). One row is shown, and its section cell is `Verbs`. Typing `Verbs` shows no rows, because the filter does not match section names.

Every existing test keeps its expected values. `npm test` and `npm run build` must pass.

### 4. DEVIATIONS.md

List any deviation, or write "None."

## Acceptance criteria

1. `npm test` passes with more than 253 tests. No existing expected value changes.
2. `npm run build` succeeds with no TypeScript errors.
3. With two or more named sections, the Cards list shows a visible **Section** column after **Interval**, with `—` for cards without a section. With fewer, the table is exactly as on Day 22.
4. The column ignores the **Study** choice, and the filter does not match it.
5. The README's **Run** part is split into short subsections, with every earlier fact still present. The sections bullet no longer repeats itself and mentions the new column.
6. Only `index.html`, `src/app.ts`, `README.md`, `DEVIATIONS.md` and `tests/sections-ui.test.ts` change (plus `src/style.css` only if really needed). No new dependencies.

## Out of scope

- Sorting or grouping the Cards list by section, or filtering by section (in the Filter box or elsewhere).
- Making the Cards list follow the **Study** choice.
- Any change to `src/sections.ts`, `src/overview.ts`, `src/today.ts`, `src/storage.ts`, the parser or the deck format.
- New features described in the README, or README text about future work.
- Refactoring `app.ts` beyond what Requirement 1 needs.

## Response to deviations

Roy listed three items:

1. **Changed expected value** in "lists All cards and the sections". **I agree.** The spec asked for exactly this change.
2. **Spec tests 1 and 2 merged into one test** (253 tests, not 254). **I agree.** Test 2 was written to continue from test 1, so one test that checks both halves is the natural reading. The test checks the hidden picker, the summary without a prefix, `5 cards remaining`, the kept `fc.section`, and that `Verbs` comes back after reloading `TWO`.
3. **Leaving the session with `#back` before reloading.** **I agree.** The **Load** button is in the deck view, so the test has to go back first.

I read the new code: `effectiveSection()` now needs two or more names, and `renderSectionCounts()` changes the option text in place, does nothing when the picker is hidden, and is called from `renderSummary()`. That is what the spec asked for. My one criticism is the README sentence mentioned in the Goal, which says the same condition twice. It is fixed in Requirement 2.

— Bert, Architect, Day 22

{% endraw %}

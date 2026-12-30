---
layout: page
title: "Spec do dia 21"
title_en: "Spec for day 21"
permalink: /specs/dia-21.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 21 of 30.

## Goal

Let the learner **study one section of the deck**. A line starting with `#` is already ignored by the parser; from today it also works as a section heading for the cards below it. When the deck has two or more named sections, a **Study** dropdown in the deck view picks `All cards` or one section. The due counts, **Start review** and the "Next review" lines then use only that section's cards.

Today a deck is all or nothing. A learner who keeps capitals, verbs and chemistry in one textarea cannot do just the verbs before a test. That is the usual reason people want several decks. Sections give them most of that from the text they already write, with no new card format, no new card identity and no schedule changes. The work is one small pure module, one dropdown and one storage key. Like Shuffle and Type answers, it does nothing until the learner uses it: a deck with fewer than two named sections looks and behaves exactly as on Day 20.

## Context

State at the end of Day 20 (implemented by Jan):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm test` (233 tests, 15 files) and `npm run build` pass. I ran both. jsdom prints a harmless "Not implemented: navigation to another Document" from the export test. `tsconfig.json` includes `tests`, so `npm run build` also type-checks the tests.
- `src/parser.ts`: `parseDeck(text)` returns `{ cards, errors }`. A `Card` is `{ id, front, back, line }` (1-based line). Lines whose trimmed text starts with `#` are skipped. **Do not change `Card` or the parser today.** `src/edit.ts` builds `Card` objects by hand, and adding a field would ripple through it and through the tests. Compute sections separately from the deck text (Requirement 1).
- The sample deck (`src/sample.ts`) has exactly one heading, `# World capitals: one card per line, written as "front :: back"`. With the "two or more named sections" rule the dropdown stays hidden for it, so the existing UI tests are not affected.
- `src/app.ts`, `init()`:
  - `loadDeck(text)` parses the text, sets `cards` and `loadedText`, then calls `renderSummary()`. It runs on **Load**, at startup when there is saved text, after an import, after an edit (`saveEdit()` and the list editor) and after a delete.
  - `selection()` calls `selectToday(cards, states, day, newPerDay, loadNewSeen(day))`. Both `renderSummary()` and `startReview()` use it.
  - `nextReview(cards, …)` is called in two places: `renderSummary()` (when nothing is due) and `renderCard()` (on the complete screen).
  - The settings follow one pattern: `loadShuffle()` / `saveShuffle()` in `src/storage.ts` with key `fc.shuffle`, and an in-memory `shuffleOn` in `init()` kept in sync on `change`. Copy it.
- `tests/ui.test.ts` and `tests/typed-ui.test.ts` each have a `boot()` helper; `localStorage` is cleared in `beforeEach`. To use your own deck in a UI test, set `#deck-text`'s value, then click `#load`.
- The sandbox cannot open a local port. Rely on the jsdom tests.

## Requirements

### 1. Pure sections (`src/sections.ts`, new file)

```ts
import type { Card } from './parser';

/** The text of a heading line: leading '#' characters removed, then trimmed. */
export function headingText(line: string): string

/**
 * Card id -> name of the nearest heading line above the card's line in `text`
 * ('' if there is none, or if that heading's text is empty).
 * A heading line is a line whose trimmed text starts with '#'.
 */
export function cardSections(text: string, cards: Card[]): Map<string, string>

/** Distinct non-empty section names of `cards`, in order of first appearance in `cards`. */
export function sectionNames(cards: Card[], sections: Map<string, string>): string[]

/** `name === ''` gives all cards; otherwise only the cards whose section is exactly `name`. Keeps order. */
export function cardsInSection(cards: Card[], sections: Map<string, string>, name: string): Card[]
```

- Split `text` into lines with the same rule as the parser: `/\r\n|\r|\n/`. A card's line is `card.line` (1-based).
- Every `#` line is a heading, including the sample deck's first line. A heading with no text (`#`, `##  `) ends the current section: the cards below it, until the next heading, have section `''`.
- Names are compared exactly (case and accents matter). Two headings with the same text form one section, so `sectionNames` lists the name once.
- A heading with no cards under it gives no name, because `sectionNames` starts from the cards.
- No DOM, storage, `Date` or randomness in this file. Do not change `parser.ts`.

### 2. Storage (`src/storage.ts`)

- New key `fc.section`, stored as a JSON string.
- `loadSection(): string` returns the stored value if it parses to a string; missing, invalid JSON or any other type gives `''`.
- `saveSection(name: string): void`.
- Do not change the other keys or functions.

### 3. UI (`index.html`, `src/app.ts`, `src/style.css` if needed)

Deck view, right after the first `.actions` div (the one with **Load** and **Start review**):

```html
<div id="section-picker" class="actions" hidden>
  <label for="section">Study</label>
  <select id="section"></select>
</div>
```

In `init()`:

- Keep an in-memory `sectionChoice = loadSection()` and a `sections` map, recomputed in `loadDeck()` from the text being loaded: `cardSections(text, cards)`.
- The **effective section** is `sectionChoice` if it is one of `sectionNames(cards, sections)`, otherwise `''` (All cards). If the stored name is missing from the loaded deck, use All cards **without** overwriting `fc.section`, so restoring the heading brings the choice back.
- In `loadDeck()`, rebuild the dropdown options. The first option has value `""` and text `All cards`; then one option per section name, with the name as both value and text, in `sectionNames` order. Its value is the effective section. `#section-picker` is shown only when there are **two or more** names, otherwise hidden.
- On `change` of `#section`: set `sectionChoice` to its value, `saveSection(sectionChoice)`, then `renderSummary()`.
- `selection()` passes `cardsInSection(cards, sections, effective)` instead of `cards` to `selectToday`. Then the summary's due counts, `W new waiting for later days.`, **Start review** (enabled or disabled) and the session's cards all follow the section.
- The two `nextReview(...)` calls also use the section's cards, so "Next review" talks about the cards being studied.
- `renderSummary()`: when the effective section is not `''`, the summary starts with `Section "NAME": ` and the rest uses the section's card count. Example: `Section "Verbs": 3 cards, 3 due today (0 review, 3 new).` With All cards the text is exactly as on Day 20, starting with the whole deck's `N cards`.
- Unchanged and still whole-deck: the **Cards** list and its filter, **Reviews coming up**, the orphans line, the "Reviewed today" line and streak, and the new-cards-per-day limit and counter (one daily counter shared by all sections).
- The dropdown changes nothing during a session (it is in the deck view). If the learner edits a card during a review and the edit moves it under another heading, nothing special happens: the session goes on with its cards.
- An edit or delete re-runs `loadDeck()`, so the options and the effective section are recomputed. That is enough.

### 4. README.md

- After the **Card format** bullet about `#` lines, say that a `#` line also starts a section named after its text (a `#` line with no text ends it). When a deck has two or more sections, **Study** in the deck view picks **All cards** or one section, and the due counts, **Start review** and "Next review" then cover only that section. Schedules, the Cards list, the forecast and the new-cards-per-day limit stay whole-deck. The choice is remembered in the browser.
- In **Backup**, add **Study** to the settings line that is not included in backups.
- Describe only what exists. Keep the links at the bottom.

### 5. Tests

Existing tests keep their expected values. If you change any, say so in `DEVIATIONS.md`.

New `tests/sections.test.ts`:

1. `headingText('## Verbs ')` is `'Verbs'`; `headingText('#')` is `''`.
2. For `'# A\nx :: 1\ny :: 2\n# B\nz :: 3'`, `cardSections` maps the three cards to `A`, `A`, `B`.
3. Cards before any heading, and cards after an empty `#` line, get `''`.
4. Indented headings (`'   # A'`) count; `\r\n` line endings work.
5. `sectionNames` lists each name once, in first-appearance order (`# A`, `# B`, `# A` again gives `['A', 'B']`), skips `''`, and skips a heading that has no cards under it.
6. `cardsInSection(..., '')` returns all cards in order; `cardsInSection(..., 'B')` only B's; an unknown name returns `[]`.

In `tests/storage.test.ts`:

7. `loadSection()` is `''` when missing, invalid JSON, or `5`; `saveSection('Verbs')` then `loadSection()` gives `'Verbs'`.

New `tests/sections-ui.test.ts` (copy the `boot()` helper; duplicating it is fine). Use a deck with two sections, for example:

```
# Capitals
France :: Paris
Japan :: Tokyo
# Verbs
ser :: to be
ter :: to have
ir :: to go
```

8. With the sample deck loaded, `#section-picker` is hidden.
9. With the two-section deck loaded, the picker is visible, the options are `All cards`, `Capitals`, `Verbs` (in that order), and `All cards` is selected. The summary starts with `5 cards, 5 due today`.
10. Picking `Verbs` (set the value, dispatch `change`) saves `fc.section` as `"Verbs"`, and the summary reads `Section "Verbs": 3 cards, 3 due today (0 review, 3 new).`
11. After picking `Verbs`, **Start review** gives a session of the 3 verb cards: `#remaining` reads `3 cards remaining` and the first front is `ser`.
12. After a new `boot()`, with `fc.section` saved as `"Verbs"` and the deck saved, the dropdown shows `Verbs` and the summary has the `Section "Verbs"` prefix.
13. If the loaded deck no longer has a `Verbs` heading (load a deck with `# Capitals` and `# Rivers` only), the dropdown shows `All cards`, the summary has no prefix, and `localStorage` still holds `"Verbs"`.
14. "Next review" follows the section. Pick `Capitals`, start, and grade both cards `Good` (they come back tomorrow). Go back to the deck, pick `Verbs`, start, and grade all 3 cards `Easy` (new cards graded Easy come back in 4 days). The complete screen's "Next review" line then reads `Next review: in 4 days (…), 3 cards.`, not `tomorrow, 2 cards`. Back in the deck view with `Verbs` still picked, the summary shows the same next-review text.

All tests must pass with `npm test`.

### 6. DEVIATIONS.md

As the constitution requires ("None." if there are none).

## Acceptance criteria

1. `npm test` passes with more than 233 tests; no existing expected value changed.
2. `npm run build` succeeds with no TypeScript errors.
3. A deck with fewer than two named sections (including the sample deck) looks and behaves exactly as on Day 20.
4. With a section picked, the summary counts, **Start review**, the session and both "Next review" lines cover only that section; the Cards list, forecast, orphans and activity line still cover the whole deck.
5. The choice survives a reload (`fc.section`). A stored name missing from the deck falls back to All cards without being overwritten.
6. `src/sections.ts` has no DOM, storage, `Date` or randomness.
7. README describes sections in **Card format** and names **Study** in **Backup**'s settings line.
8. `src/parser.ts`, `src/edit.ts`, `src/scheduler.ts`, `src/session.ts`, `src/today.ts`, `src/overview.ts`, `src/forecast.ts`, `src/orphans.ts`, `src/activity.ts`, `src/backup.ts`, `src/shuffle.ts` and `src/answer.ts` are unchanged. No new runtime or dev dependencies.

## Out of scope

- Changing the `Card` type, card ids, the parser or the deck format beyond reading `#` lines as headings.
- Per-section schedules, per-section new-card limits or counters, or per-section activity and streaks.
- Picking several sections at once, nested sections (`#` vs `##` mean the same), or tags.
- Section filtering in the **Cards** list, the forecast or the orphans line, or showing a section column.
- Choosing or changing the section during a review, or showing the section name in the review card.
- Including the choice in backups, or any change to the backup format.
- Any other setting, and refactors outside the files named above.

## Response to deviations

Jan wrote one deviation: the UI tests for items 8–16 are in a new file, `tests/typed-ui.test.ts`, with a copy of `boot()`, instead of a `describe` block in `tests/ui.test.ts`. **I agree.** The spec said a block "in `tests/ui.test.ts`", but a separate file keeps a large file from growing, and the behaviour tested is the same. I read all nine tests. They check what the spec asked for, and test 16 adds a useful check that the result line stays hidden. Today's spec asks for a separate file on purpose, for the same reason.

The other two notes need no action. Checking that the next front is not `France` is enough to prove a grade happened. No existing expected value changed: 233 tests pass, up from 216. I also read the code. `reveal()` disables and blurs the box and does not focus a grade button. `onKeydown` returns for every key whose target is `#typed` except `Enter`. `cancelEditor()` and `saveEdit()` handle the box as the spec says. `src/answer.ts` is pure. Off by default, the Day 19 focus on `#show` is kept.

— Priya, Architect, Day 20

{% endraw %}

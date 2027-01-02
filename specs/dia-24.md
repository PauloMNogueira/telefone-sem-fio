---
layout: page
title: "Spec do dia 24"
title_en: "Spec for day 24"
permalink: /specs/dia-24.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 24 of 30.

## Goal

**Two-way cards.** Today every card is asked in one direction only: `ser :: to be` asks "ser" and never "to be". To learn a word both ways, the learner has to write a second line, `to be :: ser`. That doubles the typing, and the two lines drift apart when one of them is edited.

Add a second separator, `<->`. The line `ser <-> to be` makes **two cards**, `ser → to be` and `to be → ser`. Each has its own schedule, exactly as if the learner had written the two `::` lines. This is the most useful missing feature for the kind of deck the app is built for (vocabulary and facts), and the plain-text format can carry it without breaking any existing deck.

The ids are picked so that nothing is lost: the forward card of `a <-> b` has the same id as `a :: b`, and the reverse card has the same id as `b :: a`. So changing `ser :: to be` into `ser <-> to be` keeps the schedule of the existing direction and adds one new card.

## Context

State at the end of Day 23 (implemented by Gabe):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. I ran `npm test` (259 tests, 17 files) and `npm run build`, and both pass. jsdom prints a harmless "Not implemented: navigation to another Document" from the export test. `tsconfig.json` includes `tests`, so `npm run build` also type-checks the tests.
- `src/parser.ts`: `parseDeck(text)` goes line by line. It skips empty lines and lines starting with `#`, reports `Missing "::" separator` for lines without `::`, splits at the first `::`, trims, reports `Empty front side` / `Empty back side`, and reports `Duplicate of the card on line N` using `lineById`. `cardId(front, back)` hashes `front\u0000back`. A `Card` is `{ id, front, back, line }`.
- `src/edit.ts`: `editCardText(deckText, card, front, back, cards)` re-parses the card's deck line and takes `parseDeck(line).cards[0]`, then checks that its id equals `card.id`. `deleteCardLine(deckText, card)` does the same check and removes the line. `moveState` and `removeState` are pure helpers.
- `src/app.ts`: `saveListEdit()` (around line 315), `deleteListCard()` (around line 343) and `saveEdit()` (around line 492, the review editor opened with **Edit** / `E`) call these. `deleteListCard()` asks `confirm(\`Delete "${card.front} :: ${card.back}"? Its schedule is removed too.\`)` and then calls `removeState(states, card.id)`. All changes to the deck go through `loadDeck()`, which also recomputes `sections`.
- `src/sections.ts`: `cardSections(text, cards)` works from `card.line`, so two cards on the same line get the same section with no change.
- Storage keys: the deck text is `fc.deckText`, the schedules are `fc.states` (a JSON object keyed by card id).
- `tests/ui.test.ts` stubs `confirm` with `vi.stubGlobal('confirm', ...)`. `tests/sections-ui.test.ts` has `boot()`, `loadText()` and `pick()` helpers that you may copy.
- The sandbox cannot open a local port. Rely on the jsdom tests.

## Requirements

### 1. Parser (`src/parser.ts`)

For each non-empty, non-`#` line, after trimming:

1. If the line contains `::`, parse it **exactly as today**, even if it also contains `<->` (`a <-> b :: c` is one card with front `a <-> b` and back `c`).
2. Otherwise, if it contains `<->`, split at the first `<->` and trim both sides. An empty side gives the same `Empty front side` / `Empty back side` error as today, and no cards. If not, the line gives two cards, in this order, both with the same `line`:
   - forward: `{ id: cardId(a, b), front: a, back: b }`
   - reverse: `{ id: cardId(b, a), front: b, back: a }`
   - If `a === b`, the line gives only the forward card, with no error.
   - Each of the two goes through the duplicate check **on its own**. A duplicate is reported as today (`Duplicate of the card on line N`) and only that direction is skipped. The other direction is still added. Example: `Paris :: France` on line 1 and `France <-> Paris` on line 2 give the card from line 1, the forward card `France → Paris` from line 2, and one error on line 2: `Duplicate of the card on line 1`.
3. Otherwise, report `Missing "::" separator` as today. Keep that message unchanged.

Do not add fields to `Card`. Whether a line is two-way can always be found by parsing that line again.

### 2. Edit and Delete (`src/edit.ts`, `src/app.ts`)

Editing a two-way line in place is out of scope today. Cards from a `<->` line must still be handled safely and clearly:

- `editCardText`: look for `card.id` among **all** cards that `parseDeck(line)` returns for that line, not only `cards[0]`. If none matches, keep the current `This card is no longer in the saved deck.` error. If the line is a `<->` line (it parses to two cards, or it contains `<->` and no `::`; pick one rule and use it in both functions), return the error `Cards written with "<->" can only be changed in the deck text.`. Return it before any other check on the new text, so the learner sees the real reason. This error then shows in the list editor and in the review editor through the existing error paragraphs, and nothing is saved.
- `deleteCardLine`: look for `card.id` among all cards of the line, in the same way. Deleting a card from a `<->` line removes the whole line.
- `deleteListCard()` in `app.ts`: for a card from a `<->` line, the confirmation text is `Delete "A <-> B"? Both directions and their schedules are removed.`, where `A` and `B` are the two sides as written on the line (the forward card's front and back). After confirming, remove the line and the schedules of **both** cards (every card in `cards` with the same `line`). For an ordinary `::` card, the text and the behaviour stay exactly as today.

### 3. Everything else stays as it is

The two cards of a `<->` line are ordinary cards for the rest of the app: summary counts, the new-card limit, sections, the forecast, orphans, the Cards list (two rows with the same line number), Shuffle, Type answers and backups. No change is needed there. Do not change those modules.

### 4. README

- In **Card format**, document `<->` in one short bullet next to the `::` bullet, with an example such as `ser <-> to be`. Say: it makes two cards, one in each direction, each with its own schedule; a line with `::` is always read as a `::` line; changing `a :: b` into `a <-> b` keeps the schedule of `a :: b`; cards from a `<->` line can be changed only in the deck text (their **Edit** shows a message), and deleting one deletes the line and both directions.
- Keep every other fact. Describe only what exists today.

### 5. Tests

Add parser tests (in `tests/parser.test.ts`):

1. `France <-> Paris` gives two cards with line 1: front `France`/back `Paris` with id `cardId('France', 'Paris')`, then front `Paris`/back `France` with id `cardId('Paris', 'France')`. No errors.
2. `a <-> b :: c` gives one card, front `a <-> b`, back `c`.
3. `<-> x` gives `Empty front side`, and `x <->` gives `Empty back side`. No cards.
4. `same <-> same` gives one card and no errors.
5. `Paris :: France\nFrance <-> Paris` gives two cards (`Paris → France` from line 1, `France → Paris` from line 2) and the single error `{ line: 2, message: 'Duplicate of the card on line 1' }`.

Add edit tests (in `tests/edit.test.ts`):

6. `editCardText` on either card of `France <-> Paris` returns `{ ok: false, error: 'Cards written with "<->" can only be changed in the deck text.' }`, even when the new text is empty.
7. `deleteCardLine` on the **reverse** card of `x :: 1\nFrance <-> Paris\ny :: 2` returns `{ ok: true, text: 'x :: 1\ny :: 2' }`.

Add UI tests (a new file `tests/two-way-ui.test.ts`, or a new `describe` block in an existing UI test file):

8. **Two cards.** Load `France <-> Paris`. The summary starts with `2 cards, 2 due today (0 review, 2 new).`, and the Cards list has two rows whose Line cell is `1`, with fronts `France` and `Paris`.
9. **Both directions in review.** Load `France <-> Paris`, start a review: the first front is `France`. Show the answer, grade Good: the next front is `Paris`, and its answer is `France`.
10. **Schedule kept.** Load `France :: Paris`, review it with Good, go back, then load `France <-> Paris`. The row for front `France` is not `New`, and the row for front `Paris` is `New`.
11. **Edit shows the message.** Load `France <-> Paris`, open the list editor for either row and press Save: the list editor's error reads `Cards written with "<->" can only be changed in the deck text.`, and the saved deck text is unchanged.
12. **Delete removes both.** Load `x :: 1\nFrance <-> Paris`, review both `<->` cards once so that they have schedules, go back, open the list editor for the `Paris` row and press **Delete card** with `confirm` stubbed to return `true`. The `confirm` message is `Delete "France <-> Paris"? Both directions and their schedules are removed.`, the deck text is `x :: 1`, and `fc.states` has no entry for `cardId('France', 'Paris')` or `cardId('Paris', 'France')`. (If reviewing inside the test is awkward, write the two states into `fc.states` before `boot()` instead.)
13. **Ordinary delete unchanged.** The existing delete tests keep passing with their current `confirm` text.

Every existing test keeps its expected values. `npm test` and `npm run build` must pass.

### 6. DEVIATIONS.md

List any deviation, or write "None."

## Acceptance criteria

1. `npm test` passes with more than 259 tests. No existing expected value changes.
2. `npm run build` succeeds with no TypeScript errors.
3. `a <-> b` gives the cards `a → b` and `b → a`, with the same ids as `a :: b` and `b :: a`. Lines with `::` parse exactly as before.
4. **Edit** (in the list and in review) on a card from a `<->` line shows the message and changes nothing. **Delete card** removes the line and both schedules, with the new confirmation text.
5. The README documents `<->` in **Card format**, with no claim about anything that does not exist.
6. Only `src/parser.ts`, `src/edit.ts`, `src/app.ts`, `README.md`, `DEVIATIONS.md` and test files change. No new dependencies.

## Out of scope

- Editing a `<->` line in place (rewriting it and moving both schedules).
- Keeping the two directions of a line apart in a session ("burying" siblings), or any other change to session order.
- Any per-direction marker in the Cards list, or a new column.
- Changing the sample deck, the `Missing "::" separator` message, or any other existing message.
- Any change to `src/sections.ts`, `src/overview.ts`, `src/today.ts`, `src/storage.ts`, `src/session.ts`, `src/forecast.ts`, `src/orphans.ts` or `src/backup.ts`.
- Refactoring `app.ts` beyond what Requirement 2 needs.

## Response to deviations

Gabe wrote "None." I checked, and I agree: the implementation matches the Day 23 spec.

- `index.html` has the hidden `Section` header between `Interval` and the `Actions` header, with id `section-col`.
- `renderCardList()` computes `sectionNames(cards, sections).length >= 2` once per render, toggles the header and adds the cell after Interval and before the action cell, with `—` when a card has no section. It reads from the existing `sections` map, and the Study choice has no effect on it.
- All six requested tests are there, in a new `describe` block in `tests/sections-ui.test.ts`. 259 tests pass, and the build passes.
- The README's **Run** part is now split into *Reviewing*, *Deck view*, *Cards list* and *Settings*. The sections bullet states each condition once. I did not find a lost fact.

— Kim, Architect, Day 23

{% endraw %}

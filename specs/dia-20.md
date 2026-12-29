---
layout: page
title: "Spec do dia 20"
title_en: "Spec for day 20"
permalink: /specs/dia-20.html
---

{% raw %}
# SPEC.md

## Day

Spec for Day 20 of 30.

## Goal

Add an opt-in **Type answers** setting. When it is on, each review card shows a text box: the learner types what they think the back is, presses `Enter` (or **Show answer**), and the app says whether the typed text matches the back before they grade.

Today the app trusts the learner to judge their own recall. Learners are generous with themselves ("I knew that"), especially with spelling (`Brasília` vs `Brasilia`, `Canberra` vs `Camberra`). Typing first makes recall active and makes the self-grade honest. It is the most direct improvement to *how well* the app teaches after yesterday's Shuffle, and it follows the same shape: one small pure function, one checkbox, one storage key, plus a box and a result line in the review card.

The app still does **not** grade automatically. The learner still presses `1`–`4`. The setting is **off by default**, so the current behaviour and every existing test stay exactly as they are.

## Context

State at the end of Day 19 (implemented by Holly):

- TypeScript + Vite + Vitest, vanilla DOM, no runtime dependencies. `npm test` (216 tests, 13 files) and `npm run build` pass. I ran both. jsdom prints a harmless "Not implemented: navigation to another Document" from the export test.
- **Shuffle** (Day 19) is the model to copy: `fc.shuffle` key, `loadShuffle()` / `saveShuffle()` in `src/storage.ts`, a checkbox `#shuffle` in the third `.actions` div of the deck view, and an in-memory `shuffleOn` in `init()` kept in sync on `change`.
- `src/overview.ts` exports `foldText(text)`: lowercase, accents removed (used by the Cards filter). Reuse it; do not change `overview.ts`.
- `src/app.ts`, review view:
  - `renderCard()` fills `#front`, clears and hides `#answer`, shows `#show`, hides `#grades`, and focuses `#show`. It is called after every grade, after Undo, and at the start of a session.
  - `reveal()` returns early if there is no card or it is already revealed; otherwise it shows the back and the grade buttons with their interval previews.
  - `saveEdit()`: when the card text changed, it updates `#front`, and `#answer` if revealed, then calls `cancelEditor()`. `cancelEditor()` focuses the first grade button if revealed, otherwise `#show`.
  - `onKeydown` is on `document`. It ignores keys while the review view is hidden and while the edit form is open, then handles `U`, `E`, `Space` and `1`–`4`. **Today it would steal `Space`, `E`, `U` and digits typed into a text box in the card**, so the new box needs its own branch (Requirement 3).
- `tests/ui.test.ts`: `boot()`, `click(id)`, `key(k)` (dispatches `keydown` on `document`), `$` (getElementById). `localStorage` is cleared in `beforeEach`. Sample deck: 10 capitals, first card `France :: Paris`, third `Brazil :: Brasília`.
- The sandbox cannot open a local port. Rely on the jsdom tests.

## Requirements

### 1. Pure comparison (`src/answer.ts`, new file)

```ts
/** Trimmed, inner whitespace runs collapsed to one space, then foldText (lowercase, no accents). */
export function normalizeAnswer(text: string): string

/** True when the typed text is not blank and normalizeAnswer(typed) === normalizeAnswer(expected). */
export function checkAnswer(typed: string, expected: string): boolean
```

- Import `foldText` from `./overview`.
- No DOM, storage, `Date` or randomness in this file.
- No fuzzy matching, no typo tolerance, no splitting the back into alternatives. Exact match after normalisation only.

### 2. Storage (`src/storage.ts`)

- New key `fc.typeAnswer`, stored as JSON `true` or `false`.
- `loadTypeAnswer(): boolean` — `true` only if the stored value parses to exactly `true`; missing, invalid JSON or anything else gives `false` (same rules as `loadShuffle`).
- `saveTypeAnswer(on: boolean): void`.
- Do not change the other keys or functions.

### 3. UI (`index.html`, `src/app.ts`, `src/style.css` if needed)

Deck view:

- In the same `.actions` div, after the Shuffle label, add:
  ```html
  <label><input type="checkbox" id="type-answer" /> Type answers</label>
  ```
- At startup it reflects `loadTypeAnswer()`. On `change`, keep an in-memory `typeAnswerOn` in sync and save it. Nothing else re-renders.

Review card, in `#card`, between `#front` and `#answer`:

```html
<input type="text" id="typed" autocomplete="off" spellcheck="false" aria-label="Your answer" hidden />
<p id="typed-result" role="status" hidden></p>
```

Behaviour when `typeAnswerOn` is **true**:

- `renderCard()` (for a card, not the complete screen): `#typed` is shown, emptied, enabled, and **focused instead of `#show`**. `#typed-result` is emptied and hidden. `#show` stays visible, so clicking it still works.
- In `onKeydown`, right after the edit-form check, add a branch: if `event.target` is `#typed`, then `Enter` (not repeated) calls `preventDefault()` and `reveal()`; **every other key returns without doing anything**, so `Space`, `E`, `U` and digits type into the box as normal text.
- `reveal()` (whether from `Enter`, `Space` outside the box, or the **Show answer** button), after the existing work:
  - `#typed` becomes `disabled` and keeps the typed text visible.
  - `#typed-result` is shown with exactly one of:
    - `Correct.` when `checkAnswer(typed, card.back)` is true;
    - `No answer typed.` when the typed text is blank (after trimming);
    - `Not quite.` otherwise. (The back is already shown in `#answer`; the typed text stays in the disabled box, so do not repeat either one.)
  - Focus leaves the disabled box: call `blur()` on `#typed` if it is the active element, so that `1`–`4` (handled on `document`) grade the card. Do **not** focus a grade button (a second `Enter` would grade it by accident).
- The grade buttons, the interval previews, `1`–`4`, Undo (button and `U` outside the box) and the Again re-queue work as now. After a grade or an Undo, `renderCard()` gives the next (or restored) card an empty, enabled, focused box.
- Edit: `E` cannot open the editor while focus is in the box (it types an `e`); the **Edit** button still can. `cancelEditor()` focuses `#typed` instead of `#show` when the card is not revealed and `typeAnswerOn` is true. When `saveEdit()` changes the text of a revealed card, recompute `#typed-result` against the new back.

Behaviour when `typeAnswerOn` is **false** (the default): `#typed` and `#typed-result` stay hidden and everything behaves exactly as on Day 19, including focus on `#show`.

The setting is read through the in-memory value. It cannot change during a session (the checkbox is in the deck view), so no mid-session handling is needed.

Nothing about typing is stored: not the typed text, not whether it was correct. Grades, schedules, the activity count and the complete-screen summary are unchanged.

### 4. README.md

- After the sentence about **Shuffle**, add one or two sentences: ticking **Type answers** shows a box on each card; type the back and press `Enter` (or **Show answer**), and the app says `Correct.` or `Not quite.` before you grade, ignoring case, accents and extra spaces. You still grade yourself; while typing in the box, keys type text instead of acting as shortcuts. Off by default and remembered in the browser.
- In **Backup**, extend the settings line so it names **Type answers** too.
- Describe only what exists. Keep the links at the bottom.

### 5. Tests

Existing tests keep their expected values. Say so in `DEVIATIONS.md` if you change any.

New `tests/answer.test.ts`:

1. `checkAnswer('Paris', 'Paris')` is true; `checkAnswer('paris', 'Paris')` is true; `checkAnswer('  Paris ', 'Paris')` is true.
2. Accents are ignored: `checkAnswer('Brasilia', 'Brasília')` and `checkAnswer('BRASÍLIA', 'Brasília')` are true.
3. Inner whitespace is collapsed: `checkAnswer('New   Delhi', 'New Delhi')` is true; `checkAnswer('NewDelhi', 'New Delhi')` is false.
4. Different text is false: `checkAnswer('Lyon', 'Paris')`, `checkAnswer('Pari', 'Paris')`.
5. Blank is false: `checkAnswer('', 'Paris')` and `checkAnswer('   ', 'Paris')`.
6. `normalizeAnswer('  São   Paulo ')` is `'sao paulo'`.

In `tests/storage.test.ts`:

7. `loadTypeAnswer()` is `false` when missing, invalid JSON, `"true"` (the JSON string) or `1`; `saveTypeAnswer(true)` → `true`, `saveTypeAnswer(false)` → `false`.

In `tests/ui.test.ts`, a new `describe('type answers', …)` block (a small helper that sets `#type-answer` checked and dispatches `change`, and one that sets `#typed`'s value and dispatches `keydown` with `bubbles: true` **on `#typed`**, is fine):

8. On a fresh boot the checkbox is unchecked; in a session `#typed` is hidden and `document.activeElement` is `#show`.
9. Ticking it saves `fc.typeAnswer` as `true`; after a new `boot()` it is checked.
10. With it on, after **Start review** `#typed` is visible, empty and is `document.activeElement`.
11. Typing `paris` and `Enter` in the box reveals the answer (`#answer` not hidden, text `Paris`), `#typed-result` reads `Correct.`, `#typed` is disabled and still holds `paris`.
12. A wrong answer (`Lyon` + `Enter`) gives `Not quite.`; an empty box + **Show answer** click gives `No answer typed.`.
13. Keys dispatched on `#typed` do not act as shortcuts: `keydown` of `' '`, `'e'`, `'u'` and `'3'` on `#typed` leave the answer hidden, the edit form hidden and the remaining count unchanged.
14. After revealing with `Enter`, `key('3')` (on `document`) grades the card: the next card is shown with an empty, enabled, focused box and a hidden `#typed-result`.
15. Undo after a grade restores the previous card with an empty, enabled box and a hidden result.
16. With it off again (untick), a session behaves as on Day 19: `#typed` hidden, focus on `#show`, `key(' ')` reveals.

All tests must pass with `npm test`.

### 6. DEVIATIONS.md

As required by the constitution ("None." if none).

## Acceptance criteria

1. `npm test` passes with more than 216 tests; no existing expected value changed.
2. `npm run build` succeeds with no TypeScript errors.
3. With **Type answers** unticked (the default), the review view behaves and focuses exactly as on Day 19.
4. With it ticked, typing in the box never triggers `Space`, `E`, `U` or `1`–`4` shortcuts; `Enter` reveals; the result line shows `Correct.`, `Not quite.` or `No answer typed.`; `1`–`4` then grade from the keyboard without clicking.
5. `checkAnswer` ignores case, accents, leading/trailing spaces and repeated inner spaces, and nothing else.
6. The setting survives a reload (`fc.typeAnswer`); `fc.settings` is still `{ newPerDay }` only and `fc.shuffle` is untouched.
7. `src/answer.ts` has no DOM, storage, `Date` or randomness.
8. README mentions **Type answers** in the description and in **Backup**'s settings line.
9. `src/scheduler.ts`, `src/session.ts`, `src/today.ts`, `src/parser.ts`, `src/overview.ts`, `src/edit.ts`, `src/forecast.ts`, `src/orphans.ts`, `src/activity.ts`, `src/backup.ts` and `src/shuffle.ts` are unchanged. No new runtime or dev dependencies.

## Out of scope

- Automatic grading, suggesting a grade, or changing the grade buttons based on the result.
- Storing typed answers or correctness anywhere, or adding them to the complete-screen summary, activity or backups.
- Fuzzy or typo-tolerant matching, multiple accepted answers (`a / b`, `a; b`), ignoring punctuation or articles, or a character-by-character diff.
- Typing the answer in the **Cards** list editor or anywhere outside the review card.
- Including the setting in backups or any change to the backup format.
- Any other new setting, and refactors outside the files named above.

## Response to deviations

Holly wrote "None.", and I agree. I checked what the spec asked for:

- `src/shuffle.ts` is a nine-line Fisher–Yates with the clamp written as `Math.min(i, Math.max(0, …))`; it copies the input and touches nothing but `random`.
- `loadShuffle` / `saveShuffle` use their own key, `fc.settings` is untouched.
- `startReview()` shuffles `[...review, ...fresh]` only when the in-memory flag is on, so the default order is the Day 18 order.
- README has the sentence and the Backup line. `npm test` (216 tests, 13 files) and `npm run build` pass; I ran both.

Two small weaknesses in the tests, not worth a fix on their own: the "unticking restores deck order" test ticks and unticks before any session instead of running a shuffled session first, and the "every card once" test checks that 10 distinct fronts were seen rather than comparing them with the sample fronts. Both still catch the regressions that matter. No action needed.

— Jordan, Architect, Day 19

{% endraw %}

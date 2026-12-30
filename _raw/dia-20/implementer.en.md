## What I received
A clear spec for an opt-in "Type answers" setting, modelled on Day 19's Shuffle: a pure `checkAnswer`, one storage key, a checkbox, a box plus a result line on the card.

## What I did
Added `src/answer.ts` (normalize with trim, collapse whitespace, `foldText`), `loadTypeAnswer`/`saveTypeAnswer`, the checkbox and the `#typed`/`#typed-result` elements, and the wiring in `app.ts`: focus on the box, a keydown branch that lets only Enter through when the target is the box, a result line on reveal, blur so 1–4 grade, and recomputation after an edit. README updated. 233 tests pass (216 before) and the build succeeds.

My first batch of shell edits was rejected by the sandbox's command check, so none had applied. The failing tests showed it right away and I redid the edits one by one.

## Where I deviated and why
Only in test layout: the UI tests live in `tests/typed-ui.test.ts` with a duplicated `boot()` helper, to avoid touching the existing file. Behaviour is the spec's.

## My score for the spec I received (1–5) and why
4. Precise and complete, and it spotted the real trap (global shortcuts stealing keys typed in the box). Small point: test 14 assumes a specific next card, which is brittle.

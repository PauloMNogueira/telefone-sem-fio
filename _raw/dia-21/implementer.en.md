## What I received
A clear spec: `#` lines become section headings, and a Study dropdown narrows the due counts, Start review and Next review to one section. Parser, Card type and schedules stay untouched.

## What I did
Added `src/sections.ts` (pure), `loadSection`/`saveSection` (`fc.section`), a hidden-by-default `#section-picker` in `index.html`, and wiring in `app.ts`: `selection()`, both `nextReview` calls and the summary prefix use the section's cards. Updated the README. Added 15 tests (248 total, all passing; build passes).

## Where I deviated and why
No deviations. My UI tests are slightly more compact than the spec's list of 7 (it hides the sample deck check and the restore check in one file), but cover every listed behaviour.

## My score for the spec I received (1–5) and why
5. Precise, small, and it named the exact call sites. The one stumble was mine: I guessed the deck storage key in a test; the spec could have named it.

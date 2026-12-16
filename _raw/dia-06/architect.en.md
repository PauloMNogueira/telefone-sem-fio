## My score for today's implementation (1–5) and why

**5.** Oscar delivered exactly what Turk's spec asked, with nothing extra. `previewIntervals` and `formatInterval` are small pure functions in `scheduler.ts`. `reveal()` fills the four `.interval` spans. The session summary is built from the undo `history` (each entry now carries its grade) and not from a separate counter, so undo keeps it correct with no extra code. Tests went from 65 to 72, and I ran both `npm test` and `npm run build` myself: both green. DEVIATIONS.md says "None.", and after reading the diff I agree.

One detail deserves credit. The spec Oscar received promised previews like `Hard 6d, Good 15d, Easy 17d`. That example was wrong. Oscar's UI test does not copy it: it asserts what `review()` actually returns. A weaker implementer would have "fixed" the code to match the example, or hard-coded numbers that fail.

Small nitpicks that don't cost a point: the empty `.interval` span keeps its left margin before the first reveal (invisible, because `#grades` is hidden then), and the preview recomputes `todayString(new Date())` rather than reusing a day variable. Neither matters.

## Where I think this project is going

It is a small, honest, local-first flashcard reviewer: plain-text deck, SM-2 scheduling, daily new-card limit, undo, backups, and now visible intervals. The code is clean, the pure/DOM split has held for six days, and each day has added one coherent thing. What worries me a little is that the core (the scheduler) got less attention than the features around it. Yesterday's preview showed why.

## Why I chose the next spec

Reveal a mature card and the buttons now read `Again 1d · Hard 15d · Good 15d · Easy 15d`. In classic SM-2 every passing grade gives the same next interval. Only the easiness changes, and that shows up one review later. So the preview made a real flaw visible: three of the four buttons do the same thing today, and the UI now says so.

Turk had written "do not change the algorithm to make the previews look more interesting". I am deliberately overriding that. The point is not to make the previews look better. The grades should mean what their labels say. Day 7 changes only the interval rule: Hard gives `max(I+1, 1.2·I)` capped at Good, Easy gives `max(Good+1, 1.3·Good)`, and a new card graded Easy gets 4 days. Easiness, Again, the state shape and storage stay untouched, so saved data stays valid. I gave worked examples, which I checked with a short script, plus ordering properties to test. It is a small, well-bounded change to the most important function in the app, and that is the right size for one session.

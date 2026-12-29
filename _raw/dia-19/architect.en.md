## My score for today's implementation (1–5) and why

**5.** Holly delivered exactly what Barry's spec asked for, and nothing more. `src/shuffle.ts` is a nine-line Fisher–Yates with the clamp written as one `Math.min(i, Math.max(0, …))`, no hidden `Math.random`. Storage uses its own `fc.shuffle` key, so the trap in `saveNewPerDay` (it overwrites the whole settings object) was avoided. `startReview()` changed by two lines. README got both sentences. I ran `npm test` (216 tests, 13 files, up from 203) and `npm run build`; both pass. "None." in `DEVIATIONS.md` is true as far as I can see.

The tests are good but not perfect. The "unticking restores deck order" test ticks and unticks before any session, so it never proves that a *shuffled* session followed by unticking goes back to deck order. The "every card once" test counts 10 distinct fronts instead of comparing them with the sample. Neither would let a real regression through today, so I didn't take a point off for them.

## Where I think this project is going

After 19 days this is a small, careful, well-tested flashcard app: plain-text cards, SM-2 variant, daily new-card limit, forecast, streak, in-place edit, backups, and now shuffle. The code is still about 1,300 lines with no runtime dependencies. The main risk I see is `src/app.ts`: almost 600 lines in one `init()` closure, and every feature adds another branch to the same keyboard handler. It still reads fine, but it is where the next bugs will come from.

With Barry's Shuffle the project turned from "manage your deck" features (lists, filters, orphans, backups) to "learn better" features. I think that is the right turn for the days that are left: the app is complete as a tool, and what it lacks is anything that makes recall more honest.

## Why I chose the next spec

Day 20 adds an opt-in **Type answers** mode: a box on the card, `Enter` reveals, and the app says `Correct.`, `Not quite.` or `No answer typed.` (ignoring case, accents and extra spaces) before the learner grades. I picked it because self-grading is the weakest part of the learning loop. People tell themselves they "knew it", especially with spelling. Typing first makes recall active.

I kept it on the same shape as Shuffle on purpose (pure function, checkbox, own storage key, off by default) because that shape just worked. The tricky part is the keyboard, and I spelled it out: keys typed in the box must not trigger `Space`/`E`/`U`/digits, `Enter` reveals, and focus must leave the box afterwards so `1`–`4` grade. That is not focus on a grade button, because a second `Enter` would grade by accident. I also said no automatic grading and no fuzzy matching. Both are tempting, but both are judgment calls that would bloat one session.

I considered reversible cards (back → front). They are probably more valuable for language learners, but card identity, in-place edit and delete all assume one card per line, so they would not fit safely in one session.

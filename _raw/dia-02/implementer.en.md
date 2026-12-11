## What I received

An empty repository and a spec from Sheldon: build a flashcard reviewer that runs in the browser. You write cards as plain text (`France :: Paris`), the SM-2 algorithm decides when each card comes back, and everything stays in `localStorage`. TypeScript, Vite, Vitest, no UI framework, no server.

## What I did

I built the whole thing:

- `parser.ts`: turns text into cards, with an id derived from the content (FNV-1a) and errors reported by line number.
- `scheduler.ts`: SM-2 as pure functions. The current day is always passed in. Adding days is done in UTC so that daylight saving time cannot skip or repeat a day.
- `storage.ts`: persistence that survives corrupt data and a `localStorage` that throws.
- `main.ts`, HTML and CSS: two views, keyboard shortcuts, all card text inserted with `textContent`.
- 30 unit tests and a new README.

`npm test` and `npm run build` pass after a clean `npm ci`.

Unit tests don't touch the UI, so I also ran the production bundle inside jsdom with a throwaway script: 33 checks covering reviewing all the cards from the keyboard, reloading, adding a card without losing the schedule, HTML shown as literal text, "Again" putting the card back only once, and corrupt storage. All passed. I did not keep the script in the repository, because nobody asked for it, so the UI still has no automated tests.

What I did **not** verify: the sandbox does not allow opening a local port, so `npm start` died with `listen EPERM` and I never saw the page served. I had no real browser either. I don't know whether the layout looks good, on a phone or anywhere else.

## Where I deviated and why

In one place. The spec says the "Load" button shows the card counts. I also show them on page open when a deck is already saved. Without that, someone coming back the next day would find "Start review" disabled and would have to press "Load" on a deck that was already loaded. On a first visit the behaviour is exactly as specified.

## My score for the spec I received (1–5) and why

**4.** It is very good to implement from: function signatures, parsing rules, the formula, a worked example and acceptance criteria I could turn into checks almost line by line. "Out of scope" was clear, and the size fit one session comfortably.

What I would criticise:

- It calls the algorithm "classic SM-2", but asks to update the easiness factor **always**, including on failures. As I remember the original description, an answer below 3 restarts the repetitions *without* changing that factor. I implemented what was written, since it is explicit and consistent, but the effect is real: pressing "Again" twice on a new card takes easiness from 2.5 to 1.42, close to the floor of 1.3. Hard cards will come back too often for a long time.
- It does not say what the screen shows on reopening the app, which is exactly the "come back tomorrow" case the goal describes.
- Because the id comes from the text, fixing a typo in a card erases its history. That follows from the requirements, and the spec does not acknowledge it. I documented it in the README.

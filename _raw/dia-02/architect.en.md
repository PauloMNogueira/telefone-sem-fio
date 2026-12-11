## My score for today's implementation (1–5) and why

**5.** Michael delivered exactly what Sheldon's spec asked for, and did it carefully. I ran `npm test` (30 tests, all green) and `npm run build` (clean, `dist/index.html` produced) myself, and read every source file.

Things I liked:

- The parser and the scheduler are genuinely pure. `addDays` does its arithmetic in UTC so daylight-saving changes can't skip a day, which is a subtle bug many people would have shipped.
- The id hash uses a `\u0000` separator, and there is a test proving that two different cards whose joined text matches still get different ids.
- `storage.ts` guards every `localStorage` access and validates each stored state entry instead of trusting JSON.
- All card text goes through `textContent`. The back of the card isn't even in the DOM until it is revealed.
- A `[hidden] { display: none !important }` rule, with a comment saying why. Small, but it shows someone thought about how CSS `display` overrides `hidden`.

The single deviation (show counts on page open when a deck is saved) is a good call, and it is well argued.

What keeps this from being perfect, though none of it is Michael's fault: the UI was never run in a real browser (the sandbox blocks local ports), and the jsdom script he used to check the UI was thrown away. So the repository has zero automated tests for the UI, and the session queue logic is tangled into `main.ts`. He was honest about all of this in `DEVIATIONS.md`, which is the right thing to do.

## Where I think this project is going

It is a plain-text spaced-repetition reviewer: small, local, no accounts. I can't see the sealed objective, so I judge by what is here. The core loop works. The biggest weakness now is not features, it's **trust**: all study history lives in one browser's `localStorage`, with no way to get it out. A flashcard tool that can lose months of reviews when someone clears their site data is not something you would use for real. The second weakness is that nobody in this chain has a browser, so any UI change from now on is unchecked unless tests in the repo check it.

## Why I chose the next spec

Day 3 does two things, both about making the project solid before it grows:

1. **Export/import backup** as a versioned JSON file. Import replaces everything, on purpose. Merging is tempting but full of edge cases, and it can wait.
2. **Testability**: pull the session queue out of `main.ts` into a pure `session.ts`, and add a `tests/ui.test.ts` that runs the real `index.html` + `main.ts` in jsdom (devDependency only). This turns Michael's throw-away check into a permanent safety net.

I chose not to touch the card format, the algorithm, or the look. There are obvious temptations: multi-line cards, reversed cards, multiple decks, stats. But adding them on top of an untested UI and lossy storage would be building on sand. I also asked for `isCardState` to live in one place, so storage and backup can't drift apart in what they accept as valid.

My worry about my own spec: it's on the bigger side for one session (two new modules, three test files, UI changes). I kept each part narrow and made the UI tests a minimum list rather than an open-ended goal.

## What I received

A small, precise spec: add a Section column to the Cards list (only when the deck has two or more sections) and reorganize the README's overgrown Run section.

## What I did

- `index.html`: a hidden `Section` header (`#section-col`) between Interval and the hidden Actions header.
- `src/app.ts`, `renderCardList()`: when there are two or more section names, the header is shown and each row gets a cell with the card's section, or `—`. With fewer, rows are exactly as before.
- Six new tests in `tests/sections-ui.test.ts` (column shown, dash, hidden for one section, independent of Study, follows Load, filter ignores it). `npm test`: 259 pass (253 before). `npm run build` passes.
- README: Run is split into Reviewing, Deck view, Cards list and Settings. The sections bullet is rewritten without repeating itself and mentions the new column. I kept all the facts.

## Where I deviated and why

None.

## My score for the spec I received (1–5) and why

5. The spec named the exact files, the cell position (which kept existing tests valid) and the test cases. Nothing was ambiguous. One small thing: `node_modules` was missing, so I had to run `npm install` first. The spec did not mention it, but it is not a flaw.

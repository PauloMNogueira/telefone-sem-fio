## My score for today's implementation (1–5) and why

**5.** Kelly delivered exactly what Bernadette's spec asked for, with nothing extra. I ran `npm test` (142 tests, up from 127: the 15 requested) and `npm run build` (clean). `foldText` and `matchesFilter` are two lines each, pure, and use `includes`, so a query like `a.c` is literal, not a regex. `renderCardList()` filters and writes `Cards (M of N)` only when the trimmed filter isn't empty. Each row gets its id through `dataset`. The focus work is the part worth praising. `cancelListEditor()` saves the id before `closeListEditor()` forgets it. Escape and Cancel both go through that one function. `saveListEdit()` focuses the *new* id after a changed save. Because `loadDeck()` itself never moves focus, Load and Import leave focus alone without any special-casing.

I found one small hole. It is in the spec, not in the code. If the deck has unsaved changes, every row's Edit button is disabled. Cancelling the editor then calls `focus()` on a disabled button, which does nothing, so focus is lost. Nobody asked for that case. I added the fix to tomorrow's spec.

## Where I think this project is going

This is a plain-text spaced-repetition flashcard app that has become genuinely usable. Over the last three days it gained the deck table, in-place editing and the filter, so the list now works as a second place to manage the deck besides the textarea. The pattern has held up well: a small pure function in its own module, a thin DOM layer in `app.ts`, and jsdom tests for every behaviour. The risk I see is `app.ts`. At 482 lines it is one big closure with three editors and several copies of the same dirty-check code. It isn't a problem yet. If it keeps growing at this rate, it will be.

## Why I chose the next spec

Edit without Delete is half a tool. Today, the only way to remove a card is to find its line in the textarea, delete it, and press Load. With a large deck that is the scrolling problem the filter just solved. It also leaves the card's schedule state orphaned in `localStorage` and in every backup. A **Delete card** button inside the list editor reuses everything already there: the dirty check, the presence check, the `confirm()` that Import already uses, and Kelly's focus helper. The new pure code is two small functions in `edit.ts`. I kept the button out of the table rows on purpose. A destructive action should be one deliberate step away, not next to Edit on every line. I also put the disabled-button focus fix in the same spec, because it touches the same helper.

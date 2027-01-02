---
layout: page
title: "README no fim do dia 23"
title_en: "README at the end of day 23"
permalink: /readme/dia-23.html
---

{% raw %}
# Telefone sem fio

A small flashcard reviewer that runs in your browser. You write cards as plain text, review the ones that are due today, and grade how well you remembered each one (Again / Hard / Good / Easy). A variant of the SM-2 spaced-repetition algorithm decides when each card comes back: Hard gives a shorter interval than Good, and Easy a longer one. Your deck and schedule are saved in the browser's `localStorage`; there is no server or account.

## Run

Requires [Node.js](https://nodejs.org) (developed on Node 24).

```sh
npm install   # once
npm start     # then open the address it prints
```

### Reviewing

Press **Load** to read the deck, then **Start review**. During a review, `Space` shows the answer, `1`–`4` grade it, `E` edits the current card and `U` undoes. A card graded "Again" comes back once at the end of the same session. After the answer is shown, each grade button displays when the card would come back (for example `Good 15d`). The complete screen counts the session's grades, for example `11 grades: 1 Again, 0 Hard, 10 Good, 0 Easy.`.

**Undo** (or `U`) takes back the last grade, one grade at a time, and works within the current session only; it also takes the grade back from today's count.

### Deck view

- When nothing is due, the deck summary and the complete screen say when the next review is (for example `Next review: tomorrow, 10 cards.`).
- Once some cards have a schedule, a **Reviews coming up** list shows how many reviews are due today and on each of the next six days, plus a **Later** count; new cards are not counted.
- The deck view shows how many grades you gave today and, once you have studied two or more days in a row, the streak (for example `Reviewed today: 11. Streak: 3 days.`).
- If you edit the deck text without pressing **Load**, the summary says `Unsaved changes: press Load to use them.` and **Start review** stays disabled until you load or restore the text.
- When the deck has saved schedules for cards that are no longer in it (for example after changing a line in the textarea and pressing **Load**), the deck view shows how many, and **Forget them** removes them after you confirm; it is disabled while there are unsaved changes. Keeping them is harmless: restoring the old line brings its schedule back.

### Cards list

The deck view also has a collapsible **Cards** list showing each loaded card's line, front, back, when it is next due, and its interval. When the deck has two or more sections, the list also shows each card's section (`—` if it has none).

- Each row has an **Edit** button that fixes the card's text in place and keeps its schedule, like **Edit** during a review; it is disabled while the deck has unsaved changes.
- The editor also has a **Delete card** button that, after you confirm, removes the card's line from the deck and its schedule.
- A **Filter** box shows only the cards whose front or back contains the typed text, ignoring case and accents.

### Settings

- **New cards per day** (default 20): only a limited number of never-seen cards are introduced per day, so a big deck does not bury your reviews. The summary reads `N cards, D due today (R review, F new).`, plus `W new waiting for later days.` when the limit holds some back. The setting and the daily counter are saved in the browser but are not included in backups.
- **Shuffle**: presents the session's cards in random order instead of deck order (reviews and new cards mixed). Off by default and remembered in the browser.
- **Type answers**: shows a box on each card; type the back and press `Enter` (or **Show answer**), and the app says `Correct.` or `Not quite.` before you grade, ignoring case, accents and extra spaces. You still grade yourself; while typing in the box, keys type text instead of acting as shortcuts. Off by default and remembered in the browser.

## Test and build

```sh
npm test        # unit and jsdom UI tests
npm run build   # type-check, then static build in dist/
```

`dist/` can be served by any static file host, from any sub-path.

## Card format

One card per line, written as `front :: back`:

```
# Capitals
France :: Paris
Japan :: Tokyo
Brazil :: Brasília
```

- Empty lines and lines starting with `#` are ignored as cards. A `#` line also starts a section named after its text (a `#` line with no text ends it). With two or more sections, **Study** appears in the deck view and picks **All cards** or one section, showing how many cards are due in each choice. The due counts, **Start review** and "Next review" then cover only that section, while schedules, the Cards list, the forecast and the new-cards-per-day limit stay whole-deck. The Cards list shows each card's section. The choice is remembered in the browser.
- The line is split at the first `::`, so the back may contain `::` too.
- Lines without `::`, with an empty side, or repeating an earlier card are reported with their line number and skipped.
- A card is identified by its text. You can reorder lines or add new ones without losing any schedule. Editing a line in the textarea makes it a new card, but **Edit** in the **Cards** list, or **Edit** (or `E`) during a review, fixes the current card in place: the deck line is rewritten and its schedule is kept. An edit clears Undo.

## Backup

Your progress lives only in this browser's `localStorage`. Clearing site data or switching browser or machine loses it, so use the buttons under the deck:

- **Export backup** downloads `flashcards-backup-YYYY-MM-DD.json`, containing the saved deck text, the schedule of every card and the per-day review counts behind "Reviewed today" and the streak.
- **Import backup** reads such a file and, after you confirm, **replaces** the current deck and all progress with it (nothing is merged); the review counts are replaced too, unless the file was made before they were included, in which case the current ones stay. An invalid file shows an error and changes nothing.
- The **New cards per day**, **Shuffle**, **Type answers** and **Study** settings and the daily new-card counter are kept only in the browser and are not included in backups.

## Links

- Diary (PT/EN): https://paulomnogueira.github.io/telefone-sem-fio
- Rules and harness: https://github.com/PauloMNogueira/telefone-sem-fio/tree/harness

{% endraw %}

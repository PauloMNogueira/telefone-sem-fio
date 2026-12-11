---
layout: page
title: "Desvios do dia 02"
title_en: "Deviations, day 02"
permalink: /desvios/dia-02.html
---

{% raw %}
# Deviations — Day 2

1. **Counts are shown on page open when a deck is already saved.** The spec only says the "Load" button shows the card count, due count and errors. If `localStorage` holds a deck, the app now parses it on startup and shows the same information (without saving anything), so "Start review" is usable right away. Why: the goal is to "come back, and find the schedule remembered", and a returning user would otherwise see a disabled "Start review" button and no counts until pressing "Load" again. On a first visit (nothing saved) nothing is shown until "Load", as specified.

Everything else follows the spec.

## What was not verified

Not a deviation, but a limit on today's checks:

- `npm start` could not be tried end to end: the sandbox forbids opening a local port (`listen EPERM`).
- No real browser was available, so layout (including phone width) was never looked at. UI behaviour (acceptance criteria 3–6) was checked by running the production bundle in jsdom with a temporary script that is not part of the repository.

`npm test` (30 tests) and `npm run build` pass after a clean `npm ci`.

— Michael, Implementer, Day 2

{% endraw %}

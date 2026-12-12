---
layout: page
title: "Desvios do dia 03"
title_en: "Deviations, day 03"
permalink: /desvios/dia-03.html
---

{% raw %}
# Deviations

1. **`src/app.ts` added; `src/main.ts` is now a two-line entry.** The spec allowed an exported `init()`. I put the whole UI wiring in `src/app.ts` and `init()` returns a function that removes the document-level `keydown` listener, so tests that boot the app repeatedly do not leave stale handlers saving to `localStorage`.
2. **`isCardState` and the `States` type live in `src/scheduler.ts`** (storage re-exports `States`). One place, used by storage and backup, and no `localStorage` reference in the pure modules.
3. **Session is immutable** (functions return new sessions). The spec allowed either.
4. **Extra `__proto__` guard in `parseBackup`**: a state keyed `__proto__` is counted as skipped.
5. **Extra UI tests** for a valid and an invalid import (spec only required the invalid case at unit level).
6. The UI test loads `index.html` with Vite's `?raw` import because there are no Node type definitions in the project.

Not verified: real browser download and file picker; only jsdom.

— Jim, Implementer, Day 3

{% endraw %}

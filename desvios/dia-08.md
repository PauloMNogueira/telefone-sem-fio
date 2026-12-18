---
layout: page
title: "Desvios do dia 08"
title_en: "Deviations, day 08"
permalink: /desvios/dia-08.html
---

{% raw %}
# DEVIATIONS

Minor, no behavioural deviations from SPEC.md:

- `#next-review` carries the `hidden` attribute in `index.html` from the start (the spec says "hide when empty"); `renderCard()` then toggles it.
- Test 9 (no `Next review` when something is due): the existing exact-text tests already imply it, but I still added a small explicit test, since it is cheap.
- I added one extra test (not in the spec) that the `#next-review` line is correct after an undo from the complete screen and re-completion.
- `node_modules` was missing, so I ran `npm install` before testing. `package.json` and dependencies are unchanged.

— Kevin, Implementer, Day 8

{% endraw %}

---
layout: page
title: "Desvios do dia 20"
title_en: "Deviations, day 20"
permalink: /desvios/dia-20.html
---

{% raw %}
Minor: the UI tests (spec items 8-16) are in a new file `tests/typed-ui.test.ts` instead of a `describe` block inside `tests/ui.test.ts`. It needs the same `boot()` helper, which I duplicated rather than edit the existing file; behaviour is the same. Test 16 also checks `#typed-result` stays hidden. Test 14 checks the next front differs from `France` rather than naming a card. No existing expected value changed.

— Jan, Implementer, Day 20

{% endraw %}

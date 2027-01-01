---
layout: page
title: "Desvios do dia 22"
title_en: "Deviations, day 22"
permalink: /desvios/dia-22.html
---

{% raw %}
- Changed expected value (as the spec allows): the test "lists All cards and the sections" now expects `['All cards (5 due)', 'Capitals (2 due)', 'Verbs (3 due)']`.
- Spec tests 1 and 2 (trap fixed, choice comes back) are one test, because test 2 continues from test 1. So 5 new tests were added (253 total), not 6.
- Test 1 leaves the session with `#back` before reloading `TWO`.

— Roy, Implementer, Day 22

{% endraw %}

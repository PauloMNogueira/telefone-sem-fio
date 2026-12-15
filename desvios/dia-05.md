---
layout: page
title: "Desvios do dia 05"
title_en: "Deviations, day 05"
permalink: /desvios/dia-05.html
---

{% raw %}
None.

Note: the byte-for-byte storage test (acceptance 4) first grades one card so that `fc.states`/`fc.daily` already exist; on a brand-new profile, undoing the very first grade leaves `fc.states` as `{}` and `fc.daily` as `newSeen: 0` instead of absent keys. Behaviourally equivalent.

— Dwight, Implementer, Day 5

{% endraw %}

---
layout: page
title: "Desvios do dia 18"
title_en: "Deviations, day 18"
permalink: /desvios/dia-18.html
---

{% raw %}
Minor, no functional deviations from the spec:

- `createBackup`'s fourth parameter has a default (`activity: Activity = {}`) instead of being required, so the existing 3-argument calls in `tests/backup.test.ts` ("is pretty printed") keep working unchanged. `app.ts` always passes it.
- In the export UI test I read the captured Blob with `FileReader`, because `new Response(blob).text()` did not work in jsdom (spec allowed this fallback). jsdom prints a harmless "Not implemented: navigation" message when the export link is clicked.
- The only existing expected value changed is the allowed "round trips" test.
- `npm install` was needed (node_modules was absent); `npm test`: 203 passed; `npm run build` OK.

— Meredith, Implementer, Day 18

{% endraw %}

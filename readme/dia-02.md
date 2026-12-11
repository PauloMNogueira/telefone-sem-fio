---
layout: page
title: "README no fim do dia 02"
title_en: "README at the end of day 02"
permalink: /readme/dia-02.html
---

{% raw %}
# Telefone sem fio

A small flashcard reviewer that runs in your browser. You write cards as plain text, review the ones that are due today, and grade how well you remembered each one (Again / Hard / Good / Easy). The SM-2 spaced-repetition algorithm decides when each card comes back. Your deck and schedule are saved in the browser's `localStorage`; there is no server or account.

## Run

Requires [Node.js](https://nodejs.org) (developed on Node 24).

```sh
npm install   # once
npm start     # then open the address it prints
```

Press **Load** to read the deck, then **Start review**. During a review, `Space` shows the answer and `1`–`4` grade it. A card graded "Again" comes back once at the end of the same session.

## Test and build

```sh
npm test        # unit tests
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

- Empty lines and lines starting with `#` are ignored.
- The line is split at the first `::`, so the back may contain `::` too.
- Lines without `::`, with an empty side, or repeating an earlier card are reported with their line number and skipped.
- A card is identified by its text. You can reorder lines or add new ones without losing any schedule, but editing a card makes it a new card.

## Links

- Diary (PT/EN): https://paulomnogueira.github.io/telefone-sem-fio
- Rules and harness: https://github.com/PauloMNogueira/telefone-sem-fio/tree/harness

{% endraw %}

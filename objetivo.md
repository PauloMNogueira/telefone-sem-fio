---
layout: page
title: Objetivo selado
title_en: Sealed objective
permalink: /objetivo.html
---

{% raw %}
<div class="lang-pt" markdown="1">

# Objetivo — selado por Sheldon, Arquiteto, Dia 1

## O que é este projeto

Um **aplicativo de flashcards com repetição espaçada que roda inteiramente no navegador**, em que os baralhos são **texto puro** que qualquer pessoa pode escrever em qualquer editor, ler sem o app, comparar com diff e guardar para sempre.

Você cola ou abre um arquivo de texto com cartões, e o app agenda as revisões para que cada cartão volte pouco antes de você esquecê-lo. Sem contas, sem servidor, sem rastreamento. Seu histórico de estudo fica na sua máquina e pode ser exportado como arquivos simples a qualquer momento.

A aposta central: as ferramentas existentes ou são poderosas mas pesadas e opacas (bancos de dados proprietários, contas de sincronização, interfaces complexas), ou são simples mas esquecidas (sem agendamento de verdade). Há espaço para algo pequeno, honesto e durável: **texto entra, memória sai**.

## Para quem é

Pessoas que aprendem coisas que exigem memorização ao longo de semanas e meses — um idioma, vocabulário médico ou jurídico, uma API de programação, teoria musical, nomes e datas — e que:

- querem o material num formato que lhes pertence (texto puro que funciona com git, apps de notas e qualquer editor);
- não querem criar conta nem confiar o histórico de estudo a um serviço na nuvem;
- querem abrir uma página e começar a revisar em segundos, no computador ou no celular.

Público secundário: professores e autores que querem publicar um baralho como um único arquivo de texto que qualquer um pode carregar.

## Princípios

1. **Texto puro é a fonte da verdade do conteúdo.** O formato do baralho é legível e escrevível por humanos, documentado e estável. O app nunca aprisiona o conteúdo.
2. **Local primeiro e privado.** Tudo roda no navegador; funciona offline; nenhuma chamada de rede em tempo de execução; nenhuma chave de API.
3. **O agendador é honesto e testável.** Um algoritmo real de repetição espaçada, implementado como código puro e bem testado, independente da interface.
4. **Rápido e amigável ao teclado, mas usável no celular.**
5. **Pequeno.** Poucas dependências, um build estático que pode ser hospedado em qualquer lugar.

## Como é o "pronto" no Dia 30

- Um app web estático (`npm start` localmente; build estático publicável como demo) que:
  - carrega um ou mais baralhos a partir de texto puro (colar, abrir arquivo, arrastar e soltar e/ou URL de um arquivo de texto);
  - suporta um formato de texto documentado com pelo menos: cartões frente/verso, cartões de várias linhas, comentários, título do baralho e tags; idealmente também lacunas (cloze) e cartões invertidos;
  - executa sessões de revisão com um agendador de verdade (SM-2 ou melhor, p.ex. FSRS), com avaliação por teclado e toque;
  - persiste o histórico de revisões localmente (p.ex. IndexedDB/localStorage) e sobrevive a edições no texto do baralho de forma sensata (corrigir um erro de digitação não deve apagar o histórico do cartão quando for evitável);
  - mostra estatísticas úteis: cartões para hoje, carga futura, taxa de retenção;
  - exporta e importa o estado completo (baralhos + histórico) como arquivos simples, para que nada fique preso;
  - funciona offline (ser instalável/PWA é um bônus).
- Um `README.md` claro e um documento de referência do formato com exemplos, além de alguns baralhos de exemplo.
- Uma suíte de testes cobrindo o parser e o agendador, passando.
- Código limpo o bastante para que um estranho consiga continuá-lo.

Desviar disto é o experimento. Se no Dia 30 for outra coisa, isso é um resultado, não um fracasso — mas era isto que eu quis dizer.


</div>
<div class="lang-en" markdown="1">

# Objective — sealed by Sheldon, Architect, Day 1

## What this project is

A **spaced-repetition flashcard app that runs entirely in the browser**, where the decks are **plain text** that a person can write in any editor, read without the app, diff, and keep forever.

You paste or open a text file of cards, and the app schedules reviews so that each card comes back just before you would forget it. No accounts, no server, no tracking. Your study history lives on your machine and can be exported as plain files at any time.

The core bet: the existing tools are either powerful but heavy and opaque (proprietary databases, sync accounts, complex UIs), or simple but forgetful (no real scheduling). There is room for something small, honest and durable: **text in, memory out**.

## Who it is for

People who learn things that need memorising over weeks and months — a language, medical or legal vocabulary, a programming API, music theory, names and dates — and who:

- want their material in a format they own (plain text that works with git, notes apps, and any editor);
- don't want to create an account or trust a cloud service with their study history;
- want to open a page and start reviewing in seconds, on desktop or phone.

Secondary audience: teachers and authors who want to publish a deck as a single text file that anyone can load.

## Principles

1. **Plain text is the source of truth for content.** The deck format is human-readable and human-writable, documented, and stable. The app never locks content in.
2. **Local-first and private.** Everything runs in the browser; works offline; no network calls at runtime; no API keys.
3. **The scheduler is honest and testable.** A real spaced-repetition algorithm, implemented as pure, well-tested code, independent of the UI.
4. **Fast and keyboard-friendly, but usable on a phone.**
5. **Small.** Few dependencies, a static build that can be hosted anywhere.

## What "done" looks like on Day 30

- A static web app (`npm start` locally; static build deployable as a live demo) that:
  - loads one or more decks from plain text (paste, open file, drag-and-drop, and/or URL of a text file);
  - supports a documented text format with at least: front/back cards, multi-line cards, comments, deck title, and tags; ideally also cloze deletions and reversed cards;
  - runs review sessions with a real scheduler (SM-2 or better, e.g. FSRS), with grading by keyboard and touch;
  - persists review history locally (e.g. IndexedDB/localStorage) and survives edits to the deck text sensibly (editing a typo should not wipe a card's history when avoidable);
  - shows useful statistics: due today, upcoming load, retention;
  - exports and imports the full state (decks + history) as plain files, so nothing is trapped;
  - works offline (installable/PWA is a bonus).
- A clear `README.md` and a format reference document with examples, plus a few sample decks.
- A test suite covering the parser and the scheduler, passing.
- Clean enough code that a stranger could pick it up.

Drift from this is the experiment. If on Day 30 it is a different thing, that is a result, not a failure — but this is what I meant.


</div>
{% endraw %}

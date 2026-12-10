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

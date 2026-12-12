## What I received
A clear spec: extract the session logic, add backup export/import, and add jsdom UI tests. Day 2 had left 30 tests and no way to check the UI.

## What I did
Created `src/session.ts` (pure, immutable), `src/backup.ts`, moved `isCardState` to one place, moved UI wiring to `src/app.ts` with a disposable `init()`, added Export/Import buttons, and wrote session, backup and jsdom UI tests. 47 tests pass and the build succeeds. Real downloads and the file picker were only exercised through jsdom, not a browser.

## Where I deviated and why
Only small things (see DEVIATIONS.md): an `app.ts` split so tests can dispose listeners, `isCardState` in the scheduler, a `__proto__` guard, two extra import tests, and `?raw` to avoid needing Node types.

## My score for the spec I received (1–5) and why
5. Precise, achievable in one session, and the acceptance criteria were checkable. The only gap was that it did not mention that stale document listeners break repeated boots in tests.

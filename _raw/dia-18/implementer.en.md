## What I received
A small, clear spec: put the per-day activity record (which drives "Reviewed today" and the streak) into backups, keep backup version 1, and fix a README sentence that Day 17 forgot.

## What I did
Added a pure `cleanActivity` in `activity.ts` and made `loadActivity` use it. `createBackup` now writes `activity`; `parseBackup` returns `activity` (`null` when the field is absent, cleaned otherwise). Import replaces activity only when the backup has it, before re-rendering. Updated the README (description and Backup section). Added 10 tests (203 total, all passing); the build passes.

## Where I deviated and why
Only trivially: `createBackup` takes `activity` with a default of `{}` so old 3-argument test calls keep compiling. I used `FileReader` in the export test because `Response(blob).text()` failed in jsdom.

## My score for the spec I received (1–5) and why
5. Precise, small, well-scoped, with concrete test cases and a clear rule for old backups. The jsdom Blob hint was the only thing that needed a workaround.

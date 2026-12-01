## Commands

Rudolph runs on Bun only. Run these from inside a Project, through its package scripts or `bunx rudolph ...`.

### Project

-  **`bunx @nbbaier/rudolph init`** — Scaffold a Bun Project in the current directory: `package.json` (scripts calling `rudolph` directly, plus a `test` script running vitest), `.env`, `tsconfig.json` and `vitest.config.ts` with an `@/` alias for `src/`, and optionally the starter helpers in `src/utils`. Writes no lint or format tooling.
   -  `-y, --yes`: Skip prompts and use defaults
   -  `--dry-run`: Show what would be done without making changes
   -  `--solutions-dir <dir>`: Folder for daily Solutions (default: `solutions`)
   -  `--helpers` / `--no-helpers`: Copy (or skip) the starter puzzle helpers (default: prompt; copied with `--yes`)
   -  `--install` / `--no-install`: Run (or skip) `bun install`
   -  `--git` / `--no-git`: Initialize (or skip) a git repository

### Setup & Fetching

-  **`rudolph setup [year] [day]`** — Write the day's Solution (`index.ts`), empty Sample (`sample.txt`) and test file (`dayNN.test.ts`), then download the input and puzzle. Existing files are never overwritten unless forced; a day that already has a Solution is not downloaded again.
   -  `[year]`: Year (default: `AOC_YEAR` or current)
   -  `[day]`: Day (default: today)
   -  `-f, --force`: Re-setup an existing day, overwriting its files
   -  `-o, --output-dir <dir>`: Custom output directory

-  **`rudolph input [year] [day]`** — Download puzzle input to `input.txt`.
   -  `[year]`: Year (default: `AOC_YEAR` or current)
   -  `[day]`: Day (default: latest day with a Solution in the output dir; max 25, or 12 from 2025)
   -  `-f, --force`: Re-download even if exists
   -  `-o, --output-dir <dir>`

-  **`rudolph puzzle [year] [day]`** — Download puzzle description to `puzzle.md` (uses cache if available).
   -  `[year]`: Year (default: `AOC_YEAR` or current)
   -  `[day]`: Day (default: latest day with a Solution in the output dir; max 25, or 12 from 2025)
   -  `-f, --force`: Re-download even if exists
   -  `--no-print`: Don't print puzzle to console
   -  `-o, --output-dir <dir>`

-  **`rudolph refresh [year] [day]`** — Re-fetch puzzle description (useful for getting Part 2 after solving Part 1).
   -  `[year]`: Year (default: `AOC_YEAR` or current)
   -  `[day]`: Day (default: latest day with a Solution in the output dir; max 25, or 12 from 2025)
   -  `-f, --force`: Force refresh even if Part 1 isn't complete locally
   -  `-o, --output-dir <dir>`

### Running Solutions

-  **`rudolph run <target> [year] [day] [part]`** — Run your Solution with timing.
   -  `<target>`: `sample` or `input`. `sample` runs only against `sample.txt`, and exits with an error pointing to the day's tests when the Sample is missing or empty.
   -  `[year]`: Year (default: `AOC_YEAR` or current)
   -  `[day]`: Day (default: latest day with a Solution in the output dir; max 25, or 12 from 2025)
   -  `[part]`: `1`, `2`, or `both` (default: `both`)
   -  `-o, --output-dir <dir>`

### Submitting & Tracking

-  **`rudolph answer <year> <day> <part>`** — Run your Solution against `input.txt` and submit the answer to AoC.
   -  `<year>`: Year (e.g., 2024)
   -  `<day>`: Day number (1-25)
   -  `<part>`: `1`, `2`, or `both`
   -  `--no-refresh`: Skip auto-refreshing puzzle after correct Part 1
   -  `-o, --output-dir <dir>`

-  **`rudolph guesses [year] [day]`** — Show guess history for a specific day.
   -  `[year]`: Year (default: `AOC_YEAR` or current)
   -  `[day]`: Day (default: latest day with a Solution in the output dir; max 25, or 12 from 2025)
   -  `--json`: Output as JSON
   -  `-o, --output-dir <dir>`

-  **`rudolph stars [year]`** — Show the stars earned for a year, fetched from Advent of Code.
   -  `[year]`: Year (default: `AOC_YEAR` or current)
   -  `--json`: Output as JSON

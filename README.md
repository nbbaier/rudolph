# rudolph: Advent of Code Helper

<div align="center">
  <img src="./banner.png" alt="Rudolph banner">
</div>

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![npm version](https://img.shields.io/npm/v/@nbbaier/rudolph.svg)](https://www.npmjs.com/package/@nbbaier/rudolph)

Tooling for solving Advent of Code puzzles in TypeScript with Bun. The `@nbbaier/rudolph` package ships two things together:

- **The CLI** (`rudolph`): scaffolds a Project, sets up each day, downloads inputs and puzzles, runs Solutions and submits answers.
- **The Library**: what your Solutions and tests import — the Solution contract, a few input parsers, and a vitest test harness.

## Features

- ✅ **One-command bootstrap** - `bunx @nbbaier/rudolph init` scaffolds a test-ready Bun Project
- ✅ **Day setup** - a Solution file, an empty Sample, a test file, the input and the puzzle for each day
- ✅ **Solution running** - run against the Sample or the real input, with timing
- ✅ **Testing** - `runTests` checks your Solution against the Sample or any number of Examples
- ✅ **Answer submission** - submit answers from the CLI and keep a history of your guesses
- ✅ **Multi-year support** - one Project can hold several years

## Prerequisites

> [!IMPORTANT]
> **Rudolph requires [Bun](https://bun.sh) 1.3.3 or later.** Install Bun first. Without it, `bunx` is not found, and `npx @nbbaier/rudolph` fails with a shell error such as `env: bun: No such file or directory`, because the CLI's shebang asks for Bun. Running the CLI with Node directly (`node dist/index.mjs`) prints "rudolph requires Bun" and exits.

- **[Bun](https://bun.sh) 1.3.3+**. Rudolph runs only on Bun: the CLI is a Bun script and `init` always produces a Bun Project.
- An Advent of Code session cookie, to download inputs and submit answers (see [Configuration](#configuration)).

## Quick Start

Create a Project in a new directory:

```bash
mkdir advent-of-code && cd advent-of-code
bunx @nbbaier/rudolph init

# Or accept every default without prompts
bunx @nbbaier/rudolph init --yes
```

`init` installs `@nbbaier/rudolph` as a local dependency of the Project, so from then on the package scripts (or `bunx rudolph`) use the Project's own pinned version:

```bash
bun run setup        # Set up today's puzzle (rudolph setup)
bun run run:sample   # Run the Solution against the Sample (rudolph run sample)
bun run run:input    # Run the Solution against the real input (rudolph run input)
bun run test         # Test Solutions with vitest

bunx rudolph answer 2025 1 1   # Submit part 1 of 2025 day 1
```

## Installation

There is no global install. Each Project depends on the Package locally, which pins it to the version it was scaffolded with, so old years keep working. `init` adds it for you; to add it to an existing Project by hand:

```bash
bun add -d @nbbaier/rudolph vitest
```

### Updating

From inside the Project:

```bash
bun add -d @nbbaier/rudolph@latest
```

## What `init` scaffolds

| File                      | Contents                                                                                           |
| ------------------------- | -------------------------------------------------------------------------------------------------- |
| `package.json`            | `setup`, `run:sample`, `run:input` scripts calling `rudolph`, and a `test` script (`vitest`)       |
| `.env`                    | `AOC_SESSION`, `AOC_YEAR`, `OUTPUT_DIR` and `AOC_USER_AGENT` (see [Configuration](#configuration)) |
| `tsconfig.json`           | Bun TypeScript config with an `@/*` alias for `src/`                                               |
| `vitest.config.ts`        | vitest config with the same `@/` alias                                                             |
| `src/utils/`              | Optional starter helpers (see below)                                                               |
| `README.md`, `.gitignore` | A short Project README and the usual ignores                                                       |

Dev dependencies are `@nbbaier/rudolph`, `vitest`, `typescript`, `@types/bun` and `@types/node`. `init` writes no lint or format tooling; bring your own. In a directory that already has files, `init` never overwrites them: an existing `package.json` gets the missing scripts and dev dependencies merged in (your values win), and existing `.env`, `README.md`, `tsconfig.json`, `vitest.config.ts` and starter helper files are left alone.

### Starter helpers

Unless you decline at the prompt (or pass `--no-helpers`), `init` copies a small set of puzzle helpers into `src/utils`:

- `point.ts` — `Point` and `Direction` types, the cardinal and diagonal directions, `move`
- `neighbors.ts` — `getNeighbors`, the 4 or 8 neighbors of a point
- `grid.ts` — a rectangular `Grid` addressed by `Point`
- `queue.ts` — a FIFO `Queue`

They are plain source you own: edit them freely, import them with `@/utils/...`, or delete them. Solutions stay in the solutions directory. Nothing else in the scaffold imports them, and the Package never updates them after `init`.

## Day layout

`rudolph setup` creates one directory per day under `OUTPUT_DIR`:

```
solutions/
└── 2025/
    └── day01/
        ├── index.ts          # Your Solution
        ├── day01.test.ts     # Tests (runTests)
        ├── sample.txt        # The Sample, empty until you paste it in
        ├── input.txt         # Your puzzle input (downloaded)
        └── puzzle.md         # The puzzle description (downloaded)
```

`setup` never overwrites an existing `index.ts`, `sample.txt` or test file unless you pass `--force`; it only adds the ones that are missing. A day that already has an `index.ts` is not downloaded again.

## Commands

All commands are run from inside a Project (via its scripts, or `bunx rudolph ...`). `[year]` defaults to `AOC_YEAR` or the current year. Where `[day]` is optional it defaults to the latest day with a Solution in the output directory, except for `setup`, which defaults to today. Day-based commands accept `-o, --output-dir <dir>` to override `OUTPUT_DIR`. See [docs/commands.md](docs/commands.md) for the full reference.

### `rudolph init`

Scaffold a new Project in the current directory.

```bash
rudolph init                     # Interactive setup
rudolph init --yes               # Use defaults (skip prompts)
rudolph init --dry-run           # Preview what would be done
rudolph init --solutions-dir src # Put daily Solutions in ./src
rudolph init --no-helpers        # Skip the starter helpers
rudolph init --no-install --no-git
```

### `rudolph setup [year] [day]`

Write the day's Solution, empty Sample and test file, then download the input and puzzle.

```bash
rudolph setup             # Set up today's puzzle
rudolph setup 2025 5      # Set up a specific day
rudolph setup --force     # Re-setup an existing day (overwrites its files)
```

### `rudolph run <target> [year] [day] [part]`

Run your Solution with timing. `<target>` is `sample` or `input`; `[part]` is `1`, `2` or `both` (default).

```bash
rudolph run sample          # Run against the Sample
rudolph run input           # Run against the real input
rudolph run input 2025 5    # Run a specific day
rudolph run input 2025 5 1  # Run only part 1
```

`run sample` only knows about the Sample. If `sample.txt` is missing or empty it exits with an error; test against Examples with `runTests` instead.

### `rudolph answer <year> <day> <part>`

Run the Solution against the real input and submit the answer. `<part>` is `1`, `2` or `both`. After a correct part 1 the puzzle is re-downloaded to pick up part 2 (skip with `--no-refresh`).

```bash
rudolph answer 2025 1 1
rudolph answer 2025 1 both
```

### `rudolph puzzle [year] [day]`

Download the puzzle description to `puzzle.md` and print it (cached; `--force` re-downloads, `--no-print` skips printing).

### `rudolph refresh [year] [day]`

Re-download the puzzle description, e.g. to get part 2. Refuses until part 1 is solved locally unless `--force` is given.

### `rudolph input [year] [day]`

Download the puzzle input to `input.txt` (`--force` re-downloads).

### `rudolph guesses [year] [day]`

Show the submission history for a day (`--json` for JSON).

### `rudolph stars [year]`

Show the stars earned for a year, fetched from Advent of Code (`--json` for JSON).

## Library

The Library is the Package's import surface. It has two entries:

- `@nbbaier/rudolph` — the Solution contract and the parsers. It does not import vitest.
- `@nbbaier/rudolph/test` — the test harness, `runTests`. Needs `vitest` (an optional peer dependency, installed by `init`).

### Solutions

A Solution is the default export of a day's `index.ts`: an object with optional `p1` and `p2`, each taking the input string and returning a string or number. Wrap it in `defineSolution` so a malformed export fails type checking:

```typescript
import { defineSolution } from "@nbbaier/rudolph";

function p1(input: string): number | string {
	return 0;
}

function p2(input: string): number | string {
	return 0;
}

export default defineSolution({ p1, p2 });
```

Either part may be left out until you write it. The `Solution` type is also exported.

### Parsers

```typescript
import { blocks, charGrid, ints, lines } from "@nbbaier/rudolph";

lines("a\nb\n"); // ["a", "b"] — the trailing newline is ignored
blocks("a\nb\n\nc\n"); // ["a\nb", "c"] — blank-line-separated blocks, as strings
ints("p=-3,4 v=10"); // [-3, 4, 10] — every integer in the string
ints("3-5"); // [3, 5] — a hyphen after a digit is not a sign
charGrid("ab\ncd\n"); // [["a", "b"], ["c", "d"]]
```

### Testing with `runTests`

`rudolph setup` writes a test file for each day that calls `runTests` with no expected answers, so both parts show up as todo tests:

```typescript
import { runTests } from "@nbbaier/rudolph/test";

await runTests({});
```

`runTests` finds the day's directory from the calling file, loads the Solution from its `index.ts` and registers one group of tests for the day. Run them with `bun run test`.

Give a part a **bare expected answer** to check it against the day's Sample (`sample.txt`):

```typescript
await runTests({ p1: 142, p2: 281 });
```

Or give a part a **list of Examples**. Each Example has an `output` (the expected answer) and either an inline `input` or the name of a `file` in the day's directory. Each part can have its own Examples, and each Example is reported as its own test:

```typescript
import { runTests } from "@nbbaier/rudolph/test";

await runTests({
	p1: [
		{ input: "(())", output: 0 },
		{ input: "(((", output: 3 },
	],
	p2: [
		{ file: "sample.txt", output: 5 },
		{ file: "sample2.txt", output: 117_440 },
	],
});
```

- An omitted part is a todo test.
- A bare answer for a day with a missing or empty Sample fails, telling you to use Examples.
- An expected answer for a part the Solution does not define fails.
- Pass `dir` to override the day's directory if detection fails: `await runTests({ dir: import.meta.dirname, p1: 42 })`.

The `Example` type is exported from `@nbbaier/rudolph/test`.

## Configuration

Rudolph reads a `.env` file from the current directory or the nearest parent. `init` writes one:

```bash
AOC_SESSION=your-session-cookie
AOC_YEAR=2025
OUTPUT_DIR=./solutions
AOC_USER_AGENT=your.email@example.com
```

`OUTPUT_DIR` defaults to `./aoc` when unset. `AOC_USER_AGENT` should be an email address, as Advent of Code asks of automated tools.

### Getting Your Session Cookie

1. Log in to [adventofcode.com](https://adventofcode.com)
2. Open browser developer tools (F12)
3. Go to Application/Storage → Cookies
4. Copy the value of the `session` cookie

## Troubleshooting

**Invalid Session Cookie**: If you see "403 Forbidden" errors, your session cookie may be invalid or expired. Re-copy it from your browser.

**Rate Limiting**: Advent of Code may rate limit requests. Wait a few minutes and try again.

**Missing Input**: If `input.txt` is missing, run `rudolph input` to download it.

**No Sample**: `run sample` and bare answers in `runTests` need a non-empty `sample.txt`. Paste the Sample in, or test with Examples.

## Development

```bash
bun install          # Install dependencies
bun run build        # Build the CLI and the Library into dist/
bun run dev          # Run the CLI from source
bun run test         # Run the tests
bun run typecheck    # Type check
bun run lint:boundaries  # Check package import boundaries
bun run lint         # Lint (Biome); lint:fix to apply fixes
bun run format:fix   # Format
```

## Contributing

Contributions are welcome! Please open an issue or submit a pull request on GitHub.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

MIT

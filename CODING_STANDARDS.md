# Coding Standards

Repo conventions that tooling (`tsc`, Biome) does not enforce.

## Runtime

`dist/index.mjs` ships with `#!/usr/bin/env bun` and runs on Bun only (ADR 0001). Solutions are loaded with Bun's native TypeScript loader. Do not add Node fallbacks or runtime-detection branches. The one exception is `src/require-bun.ts`, imported first by the CLI entry, which exits with a clear message when the CLI is not running on Bun.

## Error handling

- Throw a subclass of `RudolphError` (in `src/errors.ts`) for expected, user-facing domain failures. `src/index.ts` formats `RudolphError` instances cleanly as CLI errors and exits `1`.
- Define new domain error classes in `src/errors.ts` with actionable messages.

## CLI input validation

- Validate CLI arguments with Zod schemas and reuse the shared helpers in `src/utils/cli-helpers.ts` (`daySchema`, `yearSchema`, `parsePart`, `resolveDay`, `withDayYearArguments`).

## Testing and verification

- Place unit tests beside source files (`src/**/*.test.ts`); place integration and e2e tests under `tests/`.
- Every code change is done when `bun run test`, `bun run typecheck`, `bun run lint`, and `bun run lint:boundaries` all pass.
- Run the suite with `bun run test`: it builds once and runs test files in parallel. A bare `bun test` gives the same results several times slower. Do not pass `--parallel` to a bare `bun test`: each e2e file then rebuilds `dist/` while others read it.
- Tests that need the built Package call `buildPackage()` from `tests/build.ts` in `beforeAll`.

# Coding Standards

Repo conventions that tooling (`tsc`, Biome) does not enforce.

## Dual-runtime compatibility (Node and Bun)

`dist/index.mjs` ships with `#!/usr/bin/env node` and runs under both Node and Bun.

- Use `node:*` built-in modules in `src/` (e.g., `node:fs`, `node:path`).
- Guard any Bun-specific code path behind `isBun` from `src/utils/runtime.ts`. `tsconfig.json` includes `"types": ["bun"]`, so `tsc` accepts unguarded `Bun.*` calls that fail at runtime under Node.

## Error handling

- Throw a subclass of `RudolphError` (in `src/errors.ts`) for expected, user-facing domain failures. `src/index.ts` formats `RudolphError` instances cleanly as CLI errors and exits `1`.
- Define new domain error classes in `src/errors.ts` with actionable messages.

## CLI input validation

- Validate CLI arguments with Zod schemas and reuse the shared helpers in `src/utils/cli-helpers.ts` (`daySchema`, `yearSchema`, `parsePart`, `resolveDay`, `withDayYearArguments`).

## Testing and verification

- Place unit tests beside source files (`src/**/*.test.ts`); place integration and e2e tests under `tests/`.
- Every code change is done when `bun test`, `bun run typecheck`, and `bun run lint` all pass.

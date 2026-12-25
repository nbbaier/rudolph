import { expect } from "bun:test";
import { spawnSync } from "node:child_process";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dir, "..");

/**
 * Builds the Package into `dist/` for tests that run the built CLI or Library.
 *
 * The `test` script builds once before starting the parallel test workers and
 * sets `RUDOLPH_TEST_PREBUILT`, so this does nothing there: a rebuild cleans
 * `dist/` while other workers are reading it. A bare `bun test` runs files one
 * at a time and builds here.
 */
export function buildPackage(): void {
	if (process.env.RUDOLPH_TEST_PREBUILT) return;
	const build = spawnSync("bun", ["run", "build"], {
		cwd: repoRoot,
		encoding: "utf8",
		timeout: 30_000,
	});
	expect(build.error).toBeUndefined();
	expect(build.status, build.stderr).toBe(0);
}

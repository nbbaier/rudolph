import {
	afterEach,
	beforeAll,
	beforeEach,
	describe,
	expect,
	test,
} from "bun:test";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dir, "../..");
const cliPath = path.join(repoRoot, "dist/index.mjs");

beforeAll(() => {
	const build = spawnSync("bun", ["run", "build"], {
		cwd: repoRoot,
		encoding: "utf8",
		timeout: 30_000,
	});
	expect(build.error).toBeUndefined();
	expect(build.status, build.stderr).toBe(0);
}, 35_000);

for (const runtime of ["node", "bun"]) {
	for (const esm of [true, false]) {
		describe(`built CLI runners: ${runtime}, ${esm ? "ESM" : "no package type"}`, () => {
			let workspace: string;
			let dayPath: string;

			beforeEach(() => {
				// A separate cwd with no node_modules catches accidental workspace tsx resolution.
				workspace = fs.mkdtempSync(path.join(os.tmpdir(), "rudolph runner #"));
				if (esm) {
					fs.writeFileSync(
						path.join(workspace, "package.json"),
						JSON.stringify({ type: "module" }),
					);
				}
				dayPath = path.join(workspace, "aoc/2025/day01");
				fs.mkdirSync(dayPath, { recursive: true });
				fs.writeFileSync(path.join(dayPath, "sample.txt"), "hello\n");
				fs.writeFileSync(path.join(dayPath, "input.txt"), "hello\n");
			});

			afterEach(() => {
				fs.rmSync(workspace, { recursive: true, force: true });
			});

			function run(args = ["run", "sample", "2025", "01"]) {
				const env = { ...process.env, FORCE_COLOR: "0", OUTPUT_DIR: "./aoc" };
				// Do not inherit warning suppression or preloaded loaders from the test host.
				delete env.NODE_OPTIONS;
				delete env.NODE_NO_WARNINGS;
				const result = spawnSync(
					runtime,
					[
						...(runtime === "node" ? ["--trace-deprecation"] : []),
						cliPath,
						...args,
					],
					{ cwd: workspace, env, encoding: "utf8", timeout: 15_000 },
				);
				expect(result.error).toBeUndefined();
				expect(result.stderr).not.toContain("DEP0205");
				return result;
			}

			test("loads a typed solution without a workspace tsx installation", () => {
				fs.writeFileSync(
					path.join(dayPath, "index.ts"),
					`export default {
						p1: (input: string): number => input.trim().length,
						p2: (_input: string): number => 42,
					};`,
				);
				const result = run();
				expect(result.status, result.stderr).toBe(0);
				expect(result.stdout).toContain("p1: 5");
				expect(result.stdout).toContain("p2: 42");
			});

			test("supports enums and transitive extensionless imports", () => {
				fs.writeFileSync(
					path.join(dayPath, "value.ts"),
					"export const value = 42;",
				);
				fs.writeFileSync(
					path.join(dayPath, "helper.ts"),
					`import { value } from "./value";
					enum Offset { One = 1 }
					export const answer = value + Offset.One;`,
				);
				fs.writeFileSync(
					path.join(dayPath, "index.ts"),
					`import { answer } from "./helper";
					export default { p1: () => answer, p2: () => answer + 1 };`,
				);
				const result = run();
				expect(result.status, result.stderr).toBe(0);
				expect(result.stdout).toContain("p1: 43");
				expect(result.stdout).toContain("p2: 44");
			});

			test("rejects a solution missing part two", () => {
				fs.writeFileSync(
					path.join(dayPath, "index.ts"),
					"export default { p1: () => 1 };",
				);
				const result = run();
				expect(result.status).toBe(1);
				expect(result.stderr).toContain("must default-export");
			});

			for (const command of ["run", "answer"]) {
				test(`${command} reports the original import failure`, () => {
					fs.writeFileSync(
						path.join(dayPath, "index.ts"),
						`import "./missing-helper";
						export default { p1: () => 1, p2: () => 2 };`,
					);
					const result = run(
						command === "run"
							? ["run", "sample", "2025", "01"]
							: ["answer", "2025", "01", "1", "--no-refresh"],
					);
					expect(result.status).toBe(1);
					expect(result.stderr).toContain("Failed to import runner");
					expect(result.stderr).toContain("missing-helper");
				});
			}
		});
	}
}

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
import { scaffoldProject } from "../../src/utils/init/scaffold";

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

test("a generated Bun project's sample script runs the local CLI with Bun", async () => {
	const workspace = fs.mkdtempSync(
		path.join(os.tmpdir(), "rudolph-bun-script-"),
	);
	try {
		await scaffoldProject({
			projectName: "bun-solutions",
			cwd: workspace,
			aocSession: "",
			aocYear: "2025",
			aocUserAgent: "",
			solutionsDir: "solutions",
		});
		// Stand in for the bin link created by a local package installation.
		const binDir = path.join(workspace, "node_modules/.bin");
		fs.mkdirSync(binDir, { recursive: true });
		fs.symlinkSync(cliPath, path.join(binDir, "rudolph"));
		const dayPath = path.join(workspace, "solutions/2025/day01");
		fs.mkdirSync(dayPath, { recursive: true });
		fs.writeFileSync(path.join(dayPath, "sample.txt"), "hello\n");
		fs.writeFileSync(
			path.join(dayPath, "index.ts"),
			`export default {
				p1: () => typeof Bun !== "undefined" ? "bun-runtime" : "node-runtime",
				p2: () => Bun.file(import.meta.path).size > 0 ? "bun-api" : "empty",
			};`,
		);
		const result = spawnSync("bun", ["run", "run:sample", "2025", "01"], {
			cwd: workspace,
			env: { ...process.env, OUTPUT_DIR: "./solutions", FORCE_COLOR: "0" },
			encoding: "utf8",
			timeout: 15_000,
		});
		expect(result.error).toBeUndefined();
		expect(result.status, result.stderr).toBe(0);
		expect(result.stdout).toContain("bun-runtime");
		expect(result.stdout).toContain("bun-api");
	} finally {
		fs.rmSync(workspace, { recursive: true, force: true });
	}
});

test("a generated Project's test script runs vitest with the @/ alias", async () => {
	const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "rudolph-vitest-"));
	try {
		await scaffoldProject({
			projectName: "test-ready",
			cwd: workspace,
			aocSession: "",
			aocYear: "2025",
			aocUserAgent: "",
			solutionsDir: "solutions",
		});
		// Stand in for `bun install`: reuse this repository's vitest, TypeScript and Bun types.
		fs.symlinkSync(
			path.join(repoRoot, "node_modules"),
			path.join(workspace, "node_modules"),
		);
		const libDir = path.join(workspace, "solutions/lib");
		fs.mkdirSync(libDir, { recursive: true });
		fs.writeFileSync(
			path.join(libDir, "double.ts"),
			"export const double = (n: number): number => n * 2;\n",
		);
		const dayPath = path.join(workspace, "solutions/2025/day01");
		fs.mkdirSync(dayPath, { recursive: true });
		fs.writeFileSync(
			path.join(dayPath, "index.test.ts"),
			`import { expect, test } from "vitest";
import { double } from "@/lib/double";

test("doubles through the alias", () => {
	expect(double(21)).toBe(42);
});
`,
		);

		const tests = spawnSync("bun", ["run", "test"], {
			cwd: workspace,
			env: { ...process.env, CI: "1", FORCE_COLOR: "0" },
			encoding: "utf8",
			timeout: 60_000,
		});
		expect(tests.error).toBeUndefined();
		expect(tests.status, tests.stderr + tests.stdout).toBe(0);
		expect(tests.stdout).toContain("1 passed");

		const typecheck = spawnSync(
			path.join(repoRoot, "node_modules/.bin/tsc"),
			["--noEmit", "-p", workspace],
			{ cwd: workspace, encoding: "utf8", timeout: 60_000 },
		);
		expect(typecheck.error).toBeUndefined();
		expect(typecheck.status, typecheck.stdout + typecheck.stderr).toBe(0);
	} finally {
		fs.rmSync(workspace, { recursive: true, force: true });
	}
}, 120_000);

test("the built CLI runs a Solution under Bun when executed directly", () => {
	const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "rudolph-shebang-"));
	try {
		const dayPath = path.join(workspace, "aoc/2025/day01");
		fs.mkdirSync(dayPath, { recursive: true });
		fs.writeFileSync(path.join(dayPath, "sample.txt"), "hello\n");
		fs.writeFileSync(
			path.join(dayPath, "index.ts"),
			`export default {
				p1: () => typeof Bun !== "undefined" ? "bun-runtime" : "node-runtime",
				p2: () => 0,
			};`,
		);
		const result = spawnSync(cliPath, ["run", "sample", "2025", "01"], {
			cwd: workspace,
			env: { ...process.env, FORCE_COLOR: "0", OUTPUT_DIR: "./aoc" },
			encoding: "utf8",
			timeout: 15_000,
		});
		expect(result.error).toBeUndefined();
		expect(result.status, result.stderr).toBe(0);
		expect(result.stdout).toContain("bun-runtime");
	} finally {
		fs.rmSync(workspace, { recursive: true, force: true });
	}
});

for (const esm of [true, false]) {
	describe(`built CLI runs Solutions: ${esm ? "ESM" : "no package type"}`, () => {
		let workspace: string;
		let dayPath: string;

		beforeEach(() => {
			workspace = fs.mkdtempSync(path.join(os.tmpdir(), "rudolph solution #"));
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
			const result = spawnSync("bun", [cliPath, ...args], {
				cwd: workspace,
				env,
				encoding: "utf8",
				timeout: 15_000,
			});
			expect(result.error).toBeUndefined();
			return result;
		}

		test("loads a typed Solution", () => {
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

		test("runs a Solution that defines only part one", () => {
			fs.writeFileSync(
				path.join(dayPath, "index.ts"),
				"export default { p1: () => 1 };",
			);
			const result = run();
			expect(result.status, result.stderr).toBe(0);
			expect(result.stdout).toContain("p1: 1");
			expect(result.stdout).not.toContain("p2");
		});

		test("fails clearly when the requested part is not defined", () => {
			fs.writeFileSync(
				path.join(dayPath, "index.ts"),
				"export default { p1: () => 1 };",
			);
			const result = run(["run", "sample", "2025", "01", "2"]);
			expect(result.status).toBe(1);
			expect(result.stderr).toContain("Solution");
			expect(result.stderr).toContain("does not define p2");
		});

		test("rejects a default export that is not a Solution", () => {
			fs.writeFileSync(
				path.join(dayPath, "index.ts"),
				"export default { p1: 1 };",
			);
			const result = run();
			expect(result.status).toBe(1);
			expect(result.stderr).toContain("Solution at");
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
				expect(result.stderr).toContain("Failed to import Solution");
				expect(result.stderr).toContain("missing-helper");
			});
		}
	});
}

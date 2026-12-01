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

describe("run sample in a scaffolded Project", () => {
	let workspace: string;
	let dayPath: string;

	beforeEach(async () => {
		workspace = fs.mkdtempSync(path.join(os.tmpdir(), "rudolph-run-sample-"));
		await scaffoldProject({
			projectName: "solutions",
			cwd: workspace,
			packageManager: "bun",
			aocSession: "",
			aocYear: "2025",
			aocUserAgent: "",
			solutionsDir: "solutions",
		});
		// Stand in for the bin link created by a local package installation.
		const binDir = path.join(workspace, "node_modules/.bin");
		fs.mkdirSync(binDir, { recursive: true });
		fs.symlinkSync(cliPath, path.join(binDir, "rudolph"));
		dayPath = path.join(workspace, "solutions/2025/day01");
		fs.mkdirSync(dayPath, { recursive: true });
		fs.writeFileSync(
			path.join(dayPath, "index.ts"),
			`export default {
				p1: (input: string) => \`p1:\${input.trim()}\`,
				p2: (input: string) => input.trim().length,
			};`,
		);
	});

	afterEach(() => {
		fs.rmSync(workspace, { recursive: true, force: true });
	});

	function runSample() {
		const result = spawnSync("bun", ["run", "run:sample", "2025", "01"], {
			cwd: workspace,
			env: { ...process.env, OUTPUT_DIR: "./solutions", FORCE_COLOR: "0" },
			encoding: "utf8",
			timeout: 15_000,
		});
		expect(result.error).toBeUndefined();
		return result;
	}

	function expectNoSampleFailure(result: ReturnType<typeof runSample>) {
		expect(result.status).not.toBe(0);
		expect(result.stderr).toContain("has no Sample");
		expect(result.stderr).toContain(path.join("day01", "sample.txt"));
		expect(result.stderr).toContain("day01.test.ts");
		// The Solution must not have run.
		expect(result.stdout).not.toContain("p1:");
	}

	test("fails clearly when the day has no Sample file", () => {
		expectNoSampleFailure(runSample());
	});

	test("fails clearly when the day's Sample file is empty", () => {
		fs.writeFileSync(path.join(dayPath, "sample.txt"), "");
		expectNoSampleFailure(runSample());
	});

	test("treats a whitespace-only Sample as empty", () => {
		fs.writeFileSync(path.join(dayPath, "sample.txt"), "\n  \n");
		expectNoSampleFailure(runSample());
	});

	test("runs the Solution against a non-empty Sample", () => {
		fs.writeFileSync(path.join(dayPath, "sample.txt"), "hello\n");
		const result = runSample();
		expect(result.status, result.stderr).toBe(0);
		expect(result.stdout).toContain("p1:hello");
		expect(result.stdout).toContain("p2: 5");
	});
});

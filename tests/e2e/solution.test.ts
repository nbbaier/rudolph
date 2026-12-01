import { afterEach, beforeAll, beforeEach, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createSolutionFile } from "../../src/utils";
import { scaffoldProject } from "../../src/utils/init/scaffold";

const repoRoot = path.resolve(import.meta.dir, "../..");
const cliPath = path.join(repoRoot, "dist/index.mjs");
const tscPath = path.join(repoRoot, "node_modules/.bin/tsc");

beforeAll(() => {
	const build = spawnSync("bun", ["run", "build"], {
		cwd: repoRoot,
		encoding: "utf8",
		timeout: 30_000,
	});
	expect(build.error).toBeUndefined();
	expect(build.status, build.stderr).toBe(0);
}, 35_000);

let workspace: string;
let dayPath: string;

beforeEach(async () => {
	workspace = fs.mkdtempSync(path.join(os.tmpdir(), "rudolph-solution-"));
	await scaffoldProject({
		projectName: "solutions",
		cwd: workspace,
		aocSession: "",
		aocYear: "2025",
		aocUserAgent: "",
		solutionsDir: "solutions",
	});
	// Stand in for a local installation of the Package: the bin link and the
	// package directory itself.
	const binDir = path.join(workspace, "node_modules/.bin");
	fs.mkdirSync(binDir, { recursive: true });
	fs.symlinkSync(cliPath, path.join(binDir, "rudolph"));
	const scopeDir = path.join(workspace, "node_modules/@nbbaier");
	fs.mkdirSync(scopeDir, { recursive: true });
	fs.symlinkSync(repoRoot, path.join(scopeDir, "rudolph"), "dir");
	dayPath = path.join(workspace, "solutions/2025/day01");
	fs.mkdirSync(dayPath, { recursive: true });
});

afterEach(() => {
	fs.rmSync(workspace, { recursive: true, force: true });
});

function typecheck() {
	fs.writeFileSync(
		path.join(workspace, "tsconfig.json"),
		JSON.stringify({
			compilerOptions: {
				target: "ESNext",
				module: "ESNext",
				moduleResolution: "bundler",
				strict: true,
				noEmit: true,
				types: [],
			},
			include: ["solutions/**/*"],
		}),
	);
	return spawnSync(tscPath, ["-p", workspace], {
		cwd: workspace,
		encoding: "utf8",
		timeout: 30_000,
	});
}

test("the Package's main export is the Library, not the CLI", () => {
	const result = spawnSync(
		"bun",
		[
			"-e",
			`const lib = await import("@nbbaier/rudolph");
			console.log(JSON.stringify(Object.keys(lib).sort()));`,
		],
		{ cwd: workspace, encoding: "utf8", timeout: 15_000 },
	);
	expect(result.error).toBeUndefined();
	expect(result.status, result.stderr).toBe(0);
	// Importing the Library must not start the CLI, which would print usage.
	expect(result.stdout.trim()).toBe(
		JSON.stringify(["blocks", "charGrid", "defineSolution", "ints", "lines"]),
	);
	expect(result.stderr).toBe("");
});

test("a scaffolded Solution type-checks and runs in a scaffolded Project", async () => {
	await createSolutionFile(path.join(dayPath, "index.ts"));
	fs.writeFileSync(path.join(dayPath, "sample.txt"), "hello\n");

	const check = typecheck();
	expect(check.status, check.stdout + check.stderr).toBe(0);

	const result = spawnSync("bun", ["run", "run:sample", "2025", "01"], {
		cwd: workspace,
		env: { ...process.env, OUTPUT_DIR: "./solutions", FORCE_COLOR: "0" },
		encoding: "utf8",
		timeout: 15_000,
	});
	expect(result.error).toBeUndefined();
	expect(result.status, result.stderr).toBe(0);
	expect(result.stdout).toContain("p1: 0");
	expect(result.stdout).toContain("p2: 0");
});

test("a malformed Solution export fails type checking in a scaffolded Project", () => {
	fs.writeFileSync(
		path.join(dayPath, "index.ts"),
		`import { defineSolution } from "@nbbaier/rudolph";
		export default defineSolution({ p1: (input: string) => input.length > 0 });`,
	);
	const check = typecheck();
	expect(check.status).not.toBe(0);
	expect(check.stdout).toContain("index.ts");
});

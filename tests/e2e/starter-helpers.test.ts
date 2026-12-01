import { afterEach, beforeEach, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { scaffoldProject } from "../../src/utils/init/scaffold";

const repoRoot = path.resolve(import.meta.dir, "../..");
const tscPath = path.join(repoRoot, "node_modules/.bin/tsc");
const vitestPath = path.join(repoRoot, "node_modules/vitest/vitest.mjs");

let workspace: string;

async function scaffold(helpers: boolean) {
	await scaffoldProject({
		projectName: "helpers",
		cwd: workspace,
		aocSession: "",
		aocYear: "2025",
		aocUserAgent: "",
		solutionsDir: "solutions",
		helpers,
	});
	// Stand in for `bun install`: link the dev dependencies the Project's
	// configs and tests resolve.
	for (const dep of ["vitest", "@types/bun"]) {
		const target = path.join(workspace, "node_modules", dep);
		fs.mkdirSync(path.dirname(target), { recursive: true });
		fs.symlinkSync(path.join(repoRoot, "node_modules", dep), target, "dir");
	}
}

function writeDay(relativePath: string, content: string) {
	const file = path.join(workspace, "solutions/2025/day01", relativePath);
	fs.mkdirSync(path.dirname(file), { recursive: true });
	fs.writeFileSync(file, content);
}

function typecheck() {
	return spawnSync(tscPath, ["-p", workspace], {
		cwd: workspace,
		encoding: "utf8",
		timeout: 30_000,
	});
}

function runVitest() {
	return spawnSync("bun", [vitestPath, "run"], {
		cwd: workspace,
		env: { ...process.env, FORCE_COLOR: "0", CI: "1" },
		encoding: "utf8",
		timeout: 60_000,
	});
}

beforeEach(() => {
	workspace = fs.mkdtempSync(path.join(os.tmpdir(), "rudolph-helpers-"));
});

afterEach(() => {
	fs.rmSync(workspace, { recursive: true, force: true });
});

test("accepted starter helpers are importable through the @/ alias", async () => {
	await scaffold(true);
	writeDay(
		"index.test.ts",
		`import { expect, test } from "vitest";
import { Grid } from "@/utils/grid";
import { getNeighbors } from "@/utils/neighbors";
import { CARDINALS, type Point } from "@/utils/point";
import { Queue } from "@/utils/queue";

test("helpers work", () => {
	const grid = Grid.fromInput("ab\\ncd\\n");
	const origin: Point = { x: 0, y: 0 };
	expect(grid.get({ x: 1, y: 1 })).toBe("d");
	const crlf = Grid.fromInput("ab\\r\\ncd\\r\\n\\r\\n");
	expect([crlf.rows, crlf.cols]).toEqual([2, 2]);
	expect(crlf.get({ x: 1, y: 0 })).toBe("b");
	expect(grid.getNeighbors(origin)).toHaveLength(2);
	expect(getNeighbors(origin, true)).toHaveLength(8);
	expect(CARDINALS.u).toEqual({ dx: 0, dy: -1 });
	const queue = new Queue([1, 2]);
	expect(queue.dequeue()).toBe(1);
	expect(queue.size).toBe(1);
});
`,
	);

	const check = typecheck();
	expect(check.status, check.stdout + check.stderr).toBe(0);

	const result = runVitest();
	expect(result.status, result.stdout + result.stderr).toBe(0);
	expect(result.stdout).toMatch(/1 passed/);
}, 90_000);

test("deleting the starter helpers leaves the Project type-checking and its tests running", async () => {
	await scaffold(true);
	writeDay(
		"index.test.ts",
		`import { expect, test } from "vitest";

test("a day without helpers", () => {
	expect(1 + 1).toBe(2);
});
`,
	);

	fs.rmSync(path.join(workspace, "src/utils"), {
		recursive: true,
	});

	const check = typecheck();
	expect(check.status, check.stdout + check.stderr).toBe(0);

	const result = runVitest();
	expect(result.status, result.stdout + result.stderr).toBe(0);
	expect(result.stdout).toMatch(/1 passed/);
}, 90_000);

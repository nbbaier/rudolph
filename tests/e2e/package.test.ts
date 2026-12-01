import { beforeAll, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dir, "../..");

/** The files the published Package would contain, as `bun pm pack` lists them. */
let packedFiles: string[];

beforeAll(() => {
	const build = spawnSync("bun", ["run", "build"], {
		cwd: repoRoot,
		encoding: "utf8",
		timeout: 30_000,
	});
	expect(build.status, build.stderr).toBe(0);

	const pack = spawnSync("bun", ["pm", "pack", "--dry-run"], {
		cwd: repoRoot,
		encoding: "utf8",
		timeout: 30_000,
	});
	expect(pack.status, pack.stderr).toBe(0);
	packedFiles = Array.from(
		`${pack.stdout}\n${pack.stderr}`.matchAll(/^packed \S+ (\S+)$/gm),
		(match) => match[1] as string,
	);
}, 65_000);

test("the Package contains the CLI, built to run on Bun", () => {
	expect(packedFiles).toContain("dist/index.mjs");
	const cli = fs.readFileSync(path.join(repoRoot, "dist/index.mjs"), "utf8");
	expect(cli.startsWith("#!/usr/bin/env bun\n")).toBe(true);
});

test("the CLI says it requires Bun when run by another runtime", () => {
	const run = spawnSync(
		"node",
		[path.join(repoRoot, "dist/index.mjs"), "--version"],
		{
			encoding: "utf8",
			timeout: 15_000,
		},
	);
	if (run.error) return; // Node is not installed here; nothing to check.
	expect(run.status).toBe(1);
	expect(run.stderr).toContain("rudolph requires Bun");
	expect(run.stderr).toContain("https://bun.sh");
});

test("the Package contains both Library entries with type declarations", () => {
	expect(packedFiles).toEqual(
		expect.arrayContaining([
			"dist/lib/index.mjs",
			"dist/lib/index.d.mts",
			"dist/lib/test.mjs",
			"dist/lib/test.d.mts",
		]),
	);
});

test("the Library entries pull in no CLI-only dependencies", () => {
	for (const entry of ["dist/lib/index.mjs", "dist/lib/test.mjs"]) {
		const code = fs.readFileSync(path.join(repoRoot, entry), "utf8");
		const imports = Array.from(
			code.matchAll(/\bfrom\s+["']([^"']+)["']/g),
			(match) => match[1],
		);
		expect(
			imports.filter((specifier) =>
				/^(commander|zod|chalk|@clack|arg|jsdom|defuddle|unified|remark)/.test(
					specifier ?? "",
				),
			),
		).toEqual([]);
	}
});

test("every Package export points at a packed file", () => {
	const pkg = JSON.parse(
		fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"),
	) as {
		bin: Record<string, string>;
		exports: Record<string, Record<string, string>>;
	};
	const targets = [
		...Object.values(pkg.bin),
		...Object.values(pkg.exports).flatMap((entry) => Object.values(entry)),
	].map((target) => target.replace(/^\.\//, ""));
	expect(packedFiles).toEqual(expect.arrayContaining(targets));
});

test("the Package contains the starter helper templates", () => {
	expect(packedFiles).toEqual(
		expect.arrayContaining([
			"templates/starter-helpers/grid.ts",
			"templates/starter-helpers/neighbors.ts",
			"templates/starter-helpers/point.ts",
			"templates/starter-helpers/queue.ts",
		]),
	);
});

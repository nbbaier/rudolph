import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { scaffoldProject } from "./scaffold";

describe("scaffoldProject", () => {
	let tempDir: string;

	beforeEach(() => {
		tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "rudolph-scaffold-"));
	});

	afterEach(() => {
		fs.rmSync(tempDir, { recursive: true, force: true });
	});

	test("creates project files in cwd", async () => {
		await scaffoldProject({
			projectName: "test-project",
			cwd: tempDir,
			aocSession: "test-session",
			aocYear: "2024",
			aocUserAgent: "test@example.com",
			solutionsDir: "solutions",
		});

		expect(fs.existsSync(path.join(tempDir, "package.json"))).toBe(true);
		expect(fs.existsSync(path.join(tempDir, ".env"))).toBe(true);
		expect(fs.existsSync(path.join(tempDir, "README.md"))).toBe(true);
		expect(fs.existsSync(path.join(tempDir, ".gitignore"))).toBe(true);
	});

	test("creates solutions directory", async () => {
		await scaffoldProject({
			projectName: "test-project",
			cwd: tempDir,
			aocSession: "",
			aocYear: "2024",
			aocUserAgent: "",
			solutionsDir: "my-solutions",
		});

		expect(fs.existsSync(path.join(tempDir, "my-solutions"))).toBe(true);
	});

	test("generates a Bun package.json whose scripts call rudolph directly", async () => {
		await scaffoldProject({
			projectName: "advent-test",
			cwd: tempDir,
			aocSession: "",
			aocYear: "2024",
			aocUserAgent: "",
			solutionsDir: "solutions",
		});

		const pkg = JSON.parse(
			fs.readFileSync(path.join(tempDir, "package.json"), "utf-8"),
		);
		expect(pkg.name).toBe("advent-test");
		expect(pkg.private).toBe(true);
		expect(pkg.type).toBe("module");
		expect(pkg.scripts.setup).toBe("rudolph setup");
		expect(pkg.scripts["run:input"]).toBe("rudolph run input");
		expect(pkg.scripts["run:sample"]).toBe("rudolph run sample");
		expect(pkg.dependencies).toBeUndefined();
		expect(pkg.devDependencies["@nbbaier/rudolph"]).toMatch(/^\^\d+\.\d+\.\d+/);
		expect(pkg.devDependencies.typescript).toMatch(/^\^\d+\.\d+\.\d+/);
		expect(pkg.devDependencies["@types/node"]).toMatch(/^\^\d+\.\d+\.\d+/);
		expect(pkg.devDependencies["@types/bun"]).toMatch(/^\^\d+\.\d+\.\d+/);
		expect(pkg.packageManager).toMatch(/^bun@\d+\.\d+\.\d+/);
	});

	test("makes the Project test-ready with vitest", async () => {
		await scaffoldProject({
			projectName: "advent-test",
			cwd: tempDir,
			aocSession: "",
			aocYear: "2024",
			aocUserAgent: "",
			solutionsDir: "solutions",
		});

		const pkg = JSON.parse(
			fs.readFileSync(path.join(tempDir, "package.json"), "utf-8"),
		);
		expect(pkg.devDependencies.vitest).toMatch(/^\^\d+\.\d+\.\d+/);
		expect(pkg.scripts.test).toBe("vitest");
	});

	test("writes a TypeScript config aliasing @/ to the solutions directory", async () => {
		await scaffoldProject({
			projectName: "advent-test",
			cwd: tempDir,
			aocSession: "",
			aocYear: "2024",
			aocUserAgent: "",
			solutionsDir: "my-solutions",
		});

		const tsconfig = JSON.parse(
			fs.readFileSync(path.join(tempDir, "tsconfig.json"), "utf-8"),
		);
		expect(tsconfig.compilerOptions.paths).toEqual({
			"@/*": ["./my-solutions/*"],
		});
	});

	test("writes a vitest config aliasing @/ to the solutions directory", async () => {
		await scaffoldProject({
			projectName: "advent-test",
			cwd: tempDir,
			aocSession: "",
			aocYear: "2024",
			aocUserAgent: "",
			solutionsDir: "my-solutions",
		});

		const config = fs.readFileSync(
			path.join(tempDir, "vitest.config.ts"),
			"utf-8",
		);
		expect(config).toContain('from "vitest/config"');
		expect(config).toContain('"@": fileURLToPath(new URL("./my-solutions"');
	});

	test("does not overwrite existing config files when augmenting a directory", async () => {
		fs.writeFileSync(path.join(tempDir, "tsconfig.json"), "{}\n");
		fs.writeFileSync(path.join(tempDir, "vitest.config.ts"), "// mine\n");

		await scaffoldProject({
			projectName: "existing",
			cwd: tempDir,
			aocSession: "",
			aocYear: "2024",
			aocUserAgent: "",
			solutionsDir: "solutions",
		});

		expect(fs.readFileSync(path.join(tempDir, "tsconfig.json"), "utf-8")).toBe(
			"{}\n",
		);
		expect(
			fs.readFileSync(path.join(tempDir, "vitest.config.ts"), "utf-8"),
		).toBe("// mine\n");
	});

	test("writes no linter or formatter config", async () => {
		await scaffoldProject({
			projectName: "advent-test",
			cwd: tempDir,
			aocSession: "",
			aocYear: "2024",
			aocUserAgent: "",
			solutionsDir: "solutions",
		});

		const files = fs.readdirSync(tempDir);
		expect(
			files.filter((f) => /biome|eslint|prettier|oxlint|editorconfig/i.test(f)),
		).toEqual([]);
		const pkg = JSON.parse(
			fs.readFileSync(path.join(tempDir, "package.json"), "utf-8"),
		);
		expect(
			Object.keys(pkg.devDependencies).filter((d) =>
				/biome|eslint|prettier|oxlint/.test(d),
			),
		).toEqual([]);
	});

	test("falls back to known versions when registry lookup fails", async () => {
		const originalFetch = globalThis.fetch;
		globalThis.fetch = (() =>
			Promise.reject(new Error("offline"))) as unknown as typeof fetch;
		try {
			await scaffoldProject({
				projectName: "offline-test",
				cwd: tempDir,
				aocSession: "",
				aocYear: "2024",
				aocUserAgent: "",
				solutionsDir: "solutions",
			});
		} finally {
			globalThis.fetch = originalFetch;
		}

		const pkg = JSON.parse(
			fs.readFileSync(path.join(tempDir, "package.json"), "utf-8"),
		);
		expect(pkg.dependencies).toBeUndefined();
		expect(pkg.devDependencies["@nbbaier/rudolph"]).toMatch(/^\^\d+\.\d+\.\d+/);
		expect(pkg.devDependencies.typescript).toMatch(/^\^\d+\.\d+\.\d+/);
		expect(pkg.devDependencies["@types/node"]).toMatch(/^\^\d+\.\d+\.\d+/);
		expect(pkg.devDependencies["@types/bun"]).toMatch(/^\^\d+\.\d+\.\d+/);
	});

	test("generates .env with correct values", async () => {
		await scaffoldProject({
			projectName: "test-project",
			cwd: tempDir,
			aocSession: "my-session-cookie",
			aocYear: "2023",
			aocUserAgent: "user@test.com",
			solutionsDir: "solutions",
		});

		const envContent = fs.readFileSync(path.join(tempDir, ".env"), "utf-8");
		expect(envContent).toContain("AOC_SESSION=my-session-cookie");
		expect(envContent).toContain("AOC_YEAR=2023");
		expect(envContent).toContain("AOC_USER_AGENT=user@test.com");
		expect(envContent).toContain("OUTPUT_DIR=./solutions");
	});

	test("generates a README with Bun commands only", async () => {
		await scaffoldProject({
			projectName: "aoc-2024",
			cwd: tempDir,
			aocSession: "",
			aocYear: "2024",
			aocUserAgent: "",
			solutionsDir: "solutions",
		});

		const readme = fs.readFileSync(path.join(tempDir, "README.md"), "utf-8");
		expect(readme).toContain("# aoc-2024");
		expect(readme).toContain("Advent of Code 2024");
		expect(readme).toContain("bun install");
		expect(readme).toContain("bun run setup");
		expect(readme).toContain("bun run run:sample");
		expect(readme).toContain("bun run run:input");
		expect(readme).toContain("bun run test");
		expect(readme).not.toMatch(/\b(npm|pnpm|yarn)\b/);
	});

	test("copies the starter helpers into the solutions directory when accepted", async () => {
		await scaffoldProject({
			projectName: "advent-test",
			cwd: tempDir,
			aocSession: "",
			aocYear: "2024",
			aocUserAgent: "",
			solutionsDir: "my-solutions",
			starterHelpers: true,
		});

		const helpersDir = path.join(tempDir, "my-solutions/helpers");
		expect(fs.readdirSync(helpersDir).sort()).toEqual([
			"grid.ts",
			"neighbours.ts",
			"point.ts",
			"queue.ts",
		]);
		expect(
			fs.readFileSync(path.join(helpersDir, "queue.ts"), "utf-8"),
		).toContain("export class Queue");
	});

	test("writes no starter helpers when declined", async () => {
		await scaffoldProject({
			projectName: "advent-test",
			cwd: tempDir,
			aocSession: "",
			aocYear: "2024",
			aocUserAgent: "",
			solutionsDir: "solutions",
			starterHelpers: false,
		});

		expect(fs.existsSync(path.join(tempDir, "solutions/helpers"))).toBe(false);
	});

	test("leaves existing starter helpers alone when augmenting a directory", async () => {
		const helpersDir = path.join(tempDir, "solutions/helpers");
		fs.mkdirSync(helpersDir, { recursive: true });
		fs.writeFileSync(path.join(helpersDir, "grid.ts"), "// mine\n");

		await scaffoldProject({
			projectName: "existing",
			cwd: tempDir,
			aocSession: "",
			aocYear: "2024",
			aocUserAgent: "",
			solutionsDir: "solutions",
			starterHelpers: true,
		});

		expect(fs.readFileSync(path.join(helpersDir, "grid.ts"), "utf-8")).toBe(
			"// mine\n",
		);
		expect(fs.existsSync(path.join(helpersDir, "queue.ts"))).toBe(true);
	});

	test("creates .gitignore with standard entries", async () => {
		await scaffoldProject({
			projectName: "test-project",
			cwd: tempDir,
			aocSession: "",
			aocYear: "2024",
			aocUserAgent: "",
			solutionsDir: "solutions",
		});

		const gitignore = fs.readFileSync(
			path.join(tempDir, ".gitignore"),
			"utf-8",
		);
		expect(gitignore).toContain("node_modules");
		expect(gitignore).toContain("dist");
	});

	test("appends to existing .gitignore", async () => {
		fs.writeFileSync(path.join(tempDir, ".gitignore"), "existing-entry\n");

		await scaffoldProject({
			projectName: "test-project",
			cwd: tempDir,
			aocSession: "",
			aocYear: "2024",
			aocUserAgent: "",
			solutionsDir: "solutions",
		});

		const gitignore = fs.readFileSync(
			path.join(tempDir, ".gitignore"),
			"utf-8",
		);
		expect(gitignore).toContain("existing-entry");
		expect(gitignore).toContain("node_modules");
	});
});

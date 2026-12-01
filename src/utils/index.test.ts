import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
	createSolutionFile,
	getDayPath,
	loadFile,
	writeDayFiles,
} from "./index";

describe("loadFile", () => {
	let tempDir: string;

	beforeEach(() => {
		tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "rudolph-utils-"));
	});

	afterEach(() => {
		fs.rmSync(tempDir, { recursive: true, force: true });
	});

	test("reads file content as string", () => {
		const filePath = path.join(tempDir, "test.txt");
		fs.writeFileSync(filePath, "hello world");

		const content = loadFile(filePath);
		expect(content).toBe("hello world");
	});

	test("reads multi-line files", () => {
		const filePath = path.join(tempDir, "multi.txt");
		fs.writeFileSync(filePath, "line1\nline2\nline3");

		const content = loadFile(filePath);
		expect(content).toBe("line1\nline2\nline3");
	});

	test("handles empty files", () => {
		const filePath = path.join(tempDir, "empty.txt");
		fs.writeFileSync(filePath, "");

		const content = loadFile(filePath);
		expect(content).toBe("");
	});

	test("throws on non-existent file", () => {
		expect(() => loadFile(path.join(tempDir, "nope.txt"))).toThrow();
	});
});

describe("getDayPath", () => {
	const originalEnv = process.env.OUTPUT_DIR;

	afterEach(() => {
		if (originalEnv !== undefined) {
			process.env.OUTPUT_DIR = originalEnv;
		} else {
			delete process.env.OUTPUT_DIR;
		}
	});

	test("constructs path with year and padded day", () => {
		const result = getDayPath("2024", "5", "./solutions");
		expect(result).toBe("solutions/2024/day05");
	});

	test("uses provided output dir", () => {
		const result = getDayPath("2024", "01", "/custom/path");
		expect(result).toBe("/custom/path/2024/day01");
	});

	test("uses OUTPUT_DIR env when no outputDir provided", () => {
		process.env.OUTPUT_DIR = "./my-output";
		const result = getDayPath("2024", "01");
		expect(result).toContain("my-output/2024/day01");
	});

	test("uses default ./aoc when OUTPUT_DIR not set", () => {
		delete process.env.OUTPUT_DIR;
		const result = getDayPath("2024", "01");
		expect(result).toContain("aoc/2024/day01");
	});

	test("handles double digit days without extra padding", () => {
		const result = getDayPath("2024", "25", "./out");
		expect(result).toBe("out/2024/day25");
	});
});

describe("createSolutionFile", () => {
	let tempDir: string;

	beforeEach(() => {
		tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "rudolph-solution-"));
	});

	afterEach(() => {
		fs.rmSync(tempDir, { recursive: true, force: true });
	});

	test("writes a Solution with p1 and p2 exported through defineSolution", async () => {
		const solutionPath = path.join(tempDir, "index.ts");

		await createSolutionFile(solutionPath);

		const content = fs.readFileSync(solutionPath, "utf-8");
		expect(content).toContain(
			'import { defineSolution } from "@nbbaier/rudolph";',
		);
		expect(content).toContain("function p1(");
		expect(content).toContain("function p2(");
		expect(content).toContain("export default defineSolution({ p1, p2 });");
	});

	test("requires parent directories to exist", async () => {
		const solutionPath = path.join(tempDir, "nested", "dir", "index.ts");

		await expect(createSolutionFile(solutionPath)).rejects.toThrow();
	});
});

describe("writeDayFiles", () => {
	let tempDir: string;
	let paths: { solution: string; sample: string; test: string };

	beforeEach(() => {
		tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "rudolph-day-"));
		const dayPath = path.join(tempDir, "2025", "day03");
		paths = {
			solution: path.join(dayPath, "index.ts"),
			sample: path.join(dayPath, "sample.txt"),
			test: path.join(dayPath, "day03.test.ts"),
		};
	});

	afterEach(() => {
		fs.rmSync(tempDir, { recursive: true, force: true });
	});

	test("writes the Solution, an empty Sample and the day's test file", async () => {
		expect(await writeDayFiles(paths, false)).toBe(true);

		expect(fs.readFileSync(paths.solution, "utf-8")).toContain(
			"export default defineSolution({ p1, p2 });",
		);
		expect(fs.readFileSync(paths.sample, "utf-8")).toBe("");
		expect(fs.readFileSync(paths.test, "utf-8")).toBe(
			'import { runTests } from "@nbbaier/rudolph/test";\n\nawait runTests({});\n',
		);
	});

	test("leaves an existing day alone unless forced", async () => {
		await writeDayFiles(paths, false);
		fs.writeFileSync(paths.solution, "my solution");
		fs.writeFileSync(paths.test, "my tests");

		expect(await writeDayFiles(paths, false)).toBe(false);
		expect(fs.readFileSync(paths.solution, "utf-8")).toBe("my solution");
		expect(fs.readFileSync(paths.test, "utf-8")).toBe("my tests");
	});

	test("keeps an existing test file and Sample when the Solution is missing", async () => {
		fs.mkdirSync(path.dirname(paths.test), { recursive: true });
		fs.writeFileSync(paths.test, "my tests");
		fs.writeFileSync(paths.sample, "my sample");

		expect(await writeDayFiles(paths, false)).toBe(true);
		expect(fs.readFileSync(paths.solution, "utf-8")).toContain(
			"defineSolution",
		);
		expect(fs.readFileSync(paths.test, "utf-8")).toBe("my tests");
		expect(fs.readFileSync(paths.sample, "utf-8")).toBe("my sample");
	});

	test("adds a missing test file to an existing day without touching the Solution", async () => {
		await writeDayFiles(paths, false);
		fs.writeFileSync(paths.solution, "my solution");
		fs.rmSync(paths.test);

		expect(await writeDayFiles(paths, false)).toBe(false);
		expect(fs.readFileSync(paths.solution, "utf-8")).toBe("my solution");
		expect(fs.readFileSync(paths.test, "utf-8")).toContain(
			"await runTests({});",
		);
	});

	test("rewrites an existing day's files when forced", async () => {
		await writeDayFiles(paths, false);
		fs.writeFileSync(paths.test, "my tests");

		expect(await writeDayFiles(paths, true)).toBe(true);
		expect(fs.readFileSync(paths.test, "utf-8")).toContain(
			"await runTests({});",
		);
	});
});

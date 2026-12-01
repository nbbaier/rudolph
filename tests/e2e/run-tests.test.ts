import { afterAll, beforeAll, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { writeDayFiles } from "../../src/utils";
import { buildDayPaths } from "../../src/utils/cli-helpers";
import { scaffoldProject } from "../../src/utils/init/scaffold";

// runTests registers vitest tests, so it is exercised only by running vitest
// as a subprocess inside a scaffolded Project and reading its JSON report.

const repoRoot = path.resolve(import.meta.dir, "../..");

const SOLUTION = `import { defineSolution } from "@nbbaier/rudolph";
import { upper } from "./helpers";

export default defineSolution({
	p1: (input: string) => input.trim().split("\\n").length,
	p2: (input: string) => upper(input.trim()),
});
`;
// An extensionless relative import, which only resolves through vitest.
const HELPERS =
	"export const upper = (s: string): string => s.toUpperCase();\n";

function testFile(args: string): string {
	return `import { runTests } from "@nbbaier/rudolph/test";\nrunTests(${args});\n`;
}

/** Fixture files, keyed by path under the Project's solutions/2025. */
const fixtures: Record<string, string> = {
	// Bare answers checked against the Sample.
	"day01/index.ts": SOLUTION,
	"day01/helpers.ts": HELPERS,
	"day01/sample.txt": "a\nb\nc\n",
	"day01/day01.test.ts": testFile(`{ p1: 3, p2: "A\\nB\\nC" }`),
	// A wrong answer.
	"day02/index.ts": SOLUTION,
	"day02/helpers.ts": HELPERS,
	"day02/sample.txt": "a\nb\n",
	"day02/day02.test.ts": testFile("{ p1: 99, p2: 'A\\nB' }"),
	// An omitted part.
	"day03/index.ts": SOLUTION,
	"day03/helpers.ts": HELPERS,
	"day03/sample.txt": "a\nb\nc\n",
	"day03/day03.test.ts": testFile("{ p1: 3 }"),
	// A missing Sample.
	"day04/index.ts": SOLUTION,
	"day04/helpers.ts": HELPERS,
	"day04/day04.test.ts": testFile("{ p1: 1 }"),
	// The day's directory given explicitly, from a test file elsewhere.
	"day05/index.ts": SOLUTION,
	"day05/helpers.ts": HELPERS,
	"day05/sample.txt": "a\nb\n",
	"elsewhere/day05.test.ts": `import { fileURLToPath } from "node:url";
import { runTests } from "@nbbaier/rudolph/test";
runTests({ p1: 2, dir: fileURLToPath(new URL("../day05", import.meta.url)) });
`,
	// An empty Sample.
	"day06/index.ts": SOLUTION,
	"day06/helpers.ts": HELPERS,
	"day06/sample.txt": "\n",
	"day06/day06.test.ts": testFile("{ p1: 1 }"),
	// An expected answer for a part the Solution does not define.
	"day07/index.ts": `import { defineSolution } from "@nbbaier/rudolph";
export default defineSolution({ p1: (input: string) => input.trim().length });
`,
	"day07/sample.txt": "abc\n",
	"day07/day07.test.ts": testFile("{ p1: 3, p2: 3 }"),
	// A default export that breaks the Solution contract.
	"day08/index.ts": "export default { p1: 3 };\n",
	"day08/sample.txt": "abc\n",
	"day08/day08.test.ts": testFile("{ p1: 3 }"),
	// Several inline Examples for each part, different per part, with no Sample.
	"day12/index.ts": SOLUTION,
	"day12/helpers.ts": HELPERS,
	"day12/day12.test.ts": testFile(`{
	p1: [
		{ input: "a\\nb", output: 2 },
		{ input: "a\\nb\\nc\\nd", output: 99 },
	],
	p2: [{ input: "xy", output: "XY" }],
}`),
	// Part one against the Sample, part two against several file Examples.
	"day13/index.ts": SOLUTION,
	"day13/helpers.ts": HELPERS,
	"day13/sample.txt": "a\nb\nc\n",
	"day13/small.txt": "ab\n",
	"day13/large.txt": "abcdef\n",
	"day13/day13.test.ts": testFile(`{
	p1: 3,
	p2: [
		{ file: "small.txt", output: "AB" },
		{ file: "large.txt", output: "ABCDEF" },
	],
}`),
	// A file Example naming a missing file.
	"day14/index.ts": SOLUTION,
	"day14/helpers.ts": HELPERS,
	"day14/day14.test.ts": testFile(
		`{ p1: [{ file: "missing.txt", output: 1 }] }`,
	),
	// A Solution whose part two calls part one through `this`.
	"day15/index.ts": `import { defineSolution } from "@nbbaier/rudolph";
export default defineSolution({
	p1(input: string) {
		return input.trim().length;
	},
	p2(input: string) {
		return (this.p1?.(input) as number) * 2;
	},
});
`,
	"day15/sample.txt": "abc\n",
	"day15/day15.test.ts": testFile(
		`{ p1: 3, p2: [{ input: "abcd", output: 8 }] }`,
	),
};

interface AssertionResult {
	ancestorTitles: string[];
	title: string;
	status: string;
	failureMessages: string[];
}

let workspace: string;
let report: {
	testResults: { name: string; assertionResults: AssertionResult[] }[];
};

/**
 * Installs the built Package into the Project as a copy, as a real install
 * would, so vitest treats it as a dependency in node_modules. vitest itself
 * is linked from this repository.
 */
function installPackage(projectDir: string): void {
	const packageDir = path.join(projectDir, "node_modules/@nbbaier/rudolph");
	fs.mkdirSync(packageDir, { recursive: true });
	fs.copyFileSync(
		path.join(repoRoot, "package.json"),
		path.join(packageDir, "package.json"),
	);
	fs.cpSync(path.join(repoRoot, "dist"), path.join(packageDir, "dist"), {
		recursive: true,
	});
	fs.symlinkSync(
		path.join(repoRoot, "node_modules/vitest"),
		path.join(projectDir, "node_modules/vitest"),
		"dir",
	);
}

beforeAll(async () => {
	const build = spawnSync("bun", ["run", "build"], {
		cwd: repoRoot,
		encoding: "utf8",
		timeout: 30_000,
	});
	expect(build.status, build.stderr).toBe(0);

	workspace = fs.mkdtempSync(path.join(os.tmpdir(), "rudolph-run-tests-"));
	await scaffoldProject({
		projectName: "solutions",
		cwd: workspace,
		aocSession: "",
		aocYear: "2025",
		aocUserAgent: "",
		solutionsDir: "solutions",
	});
	installPackage(workspace);

	for (const [file, contents] of Object.entries(fixtures)) {
		const filePath = path.join(workspace, "solutions/2025", file);
		fs.mkdirSync(path.dirname(filePath), { recursive: true });
		fs.writeFileSync(filePath, contents);
	}
	// A day freshly written by `setup`.
	await writeDayFiles(
		buildDayPaths("2025", "09", path.join(workspace, "solutions")),
		false,
	);

	const reportPath = path.join(workspace, "report.json");
	const run = spawnSync(
		path.join(repoRoot, "node_modules/.bin/vitest"),
		["run", "--reporter=json", `--outputFile=${reportPath}`],
		{ cwd: workspace, encoding: "utf8", timeout: 60_000 },
	);
	expect(fs.existsSync(reportPath), run.stdout + run.stderr).toBe(true);
	report = JSON.parse(fs.readFileSync(reportPath, "utf8"));
}, 120_000);

afterAll(() => {
	fs.rmSync(workspace, { recursive: true, force: true });
});

/** The reported tests from the test file at `file` under solutions/2025. */
function resultsFor(file: string): AssertionResult[] {
	const fullPath = fs.realpathSync(
		path.join(workspace, "solutions/2025", file),
	);
	const results = report.testResults.find(
		(r) => fs.realpathSync(r.name) === fullPath,
	);
	expect(results, `no report for ${file}`).toBeDefined();
	return results?.assertionResults ?? [];
}

function resultFor(file: string, part: "p1" | "p2"): AssertionResult {
	const result = resultsFor(file).find((r) => r.title === part);
	expect(result, `no ${part} test in ${file}`).toBeDefined();
	return result as AssertionResult;
}

function failureOf(result: AssertionResult): string {
	expect(result.status).toBe("failed");
	return result.failureMessages.join("\n");
}

test("bare expected answers are checked against the day's Sample", () => {
	expect(resultFor("day01/day01.test.ts", "p1").status).toBe("passed");
	expect(resultFor("day01/day01.test.ts", "p2").status).toBe("passed");
});

test("a wrong bare expected answer fails", () => {
	expect(failureOf(resultFor("day02/day02.test.ts", "p1"))).toContain("99");
	expect(resultFor("day02/day02.test.ts", "p2").status).toBe("passed");
});

test("a day's tests are grouped under the day", () => {
	const results = resultsFor("day01/day01.test.ts");
	expect(results.map((r) => r.ancestorTitles)).toEqual([["day 1"], ["day 1"]]);
});

test("a freshly set-up day reports both parts as todo", () => {
	expect(resultFor("day09/day09.test.ts", "p1").status).toBe("todo");
	expect(resultFor("day09/day09.test.ts", "p2").status).toBe("todo");
});

test("an omitted part is reported as a todo test", () => {
	expect(resultFor("day03/day03.test.ts", "p1").status).toBe("passed");
	expect(resultFor("day03/day03.test.ts", "p2").status).toBe("todo");
});

test("a bare expected answer with a missing Sample fails and points to Examples", () => {
	const message = failureOf(resultFor("day04/day04.test.ts", "p1"));
	expect(message).toContain("NoSampleError");
	expect(message).toContain("no Sample");
	expect(message).toContain("Examples");
});

test("a bare expected answer with an empty Sample fails and points to Examples", () => {
	const message = failureOf(resultFor("day06/day06.test.ts", "p1"));
	expect(message).toContain("NoSampleError");
	expect(message).toContain("no Sample");
	expect(message).toContain("Examples");
});

test("an expected answer for a part the Solution does not define fails", () => {
	expect(resultFor("day07/day07.test.ts", "p1").status).toBe("passed");
	const message = failureOf(resultFor("day07/day07.test.ts", "p2"));
	expect(message).toContain("PartNotDefinedError");
	expect(message).toContain("does not define p2");
});

test("an explicit directory overrides the one found from the call stack", () => {
	const p1 = resultFor("elsewhere/day05.test.ts", "p1");
	expect(p1.status).toBe("passed");
	expect(p1.ancestorTitles).toEqual(["day 5"]);
});

test("the test subpath ships types for runTests and Example", () => {
	fs.writeFileSync(
		path.join(workspace, "solutions/2025/day01/typed.ts"),
		`import { type Example, runTests } from "@nbbaier/rudolph/test";
runTests({ p1: 3 });
// @ts-expect-error expected answers are strings or numbers
runTests({ p1: true });
const examples: Example[] = [
	{ input: "a", output: 1 },
	{ file: "small.txt", output: "A" },
];
runTests({ p1: examples, p2: 3 });
// @ts-expect-error an Example has inline input or a file, not both
runTests({ p1: [{ input: "a", file: "small.txt", output: 1 }] });
const registered: Promise<void> = runTests({});
`,
	);
	fs.writeFileSync(
		path.join(workspace, "tsconfig.json"),
		JSON.stringify({
			compilerOptions: {
				target: "ESNext",
				module: "ESNext",
				moduleResolution: "bundler",
				strict: true,
				noEmit: true,
				skipLibCheck: true,
				types: [],
			},
			files: ["solutions/2025/day01/typed.ts"],
		}),
	);
	const check = spawnSync(
		path.join(repoRoot, "node_modules/.bin/tsc"),
		["-p", workspace],
		{ cwd: workspace, encoding: "utf8", timeout: 30_000 },
	);
	expect(check.status, check.stdout + check.stderr).toBe(0);
});

/** The reported test titled `title` in the test file at `file`. */
function resultTitled(file: string, title: string): AssertionResult {
	const result = resultsFor(file).find((r) => r.title === title);
	expect(result, `no test titled "${title}" in ${file}`).toBeDefined();
	return result as AssertionResult;
}

test("parts are called on the Solution, so `this` reaches the other part", () => {
	expect(resultFor("day15/day15.test.ts", "p1").status).toBe("passed");
	const p2 = report.testResults
		.find((r) => r.name.endsWith("day15/day15.test.ts"))
		?.assertionResults.find((a) => a.title.startsWith("p2"));
	expect(p2?.failureMessages ?? []).toEqual([]);
	expect(p2?.status).toBe("passed");
});

test("each inline Example is checked as its own named test", () => {
	const file = "day12/day12.test.ts";
	expect(resultTitled(file, "p1 example 1").status).toBe("passed");
	expect(failureOf(resultTitled(file, "p1 example 2"))).toContain("99");
	expect(resultTitled(file, "p2 example 1").status).toBe("passed");
	expect(resultsFor(file).map((r) => r.ancestorTitles)).toEqual([
		["day 12"],
		["day 12"],
		["day 12"],
	]);
});

test("file Examples read their input from the day's directory, alongside a bare answer", () => {
	const file = "day13/day13.test.ts";
	expect(resultFor(file, "p1").status).toBe("passed");
	expect(resultTitled(file, "p2 small.txt").status).toBe("passed");
	expect(resultTitled(file, "p2 large.txt").status).toBe("passed");
});

test("a file Example naming a missing file fails and names the file", () => {
	const message = failureOf(
		resultTitled("day14/day14.test.ts", "p1 missing.txt"),
	);
	expect(message).toContain("ExampleFileNotFoundError");
	expect(message).toContain("Example file");
	expect(message).toContain(path.join("day14", "missing.txt"));
});

test("a default export that breaks the Solution contract fails", () => {
	const message = failureOf(resultFor("day08/day08.test.ts", "p1"));
	expect(message).toContain("InvalidSolutionError");
	expect(message).toContain("defineSolution");
});

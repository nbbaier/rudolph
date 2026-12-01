import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test, vi } from "vitest";
import { isSolution, type Solution } from "./solution";

/** An expected answer for one part, as a Solution part returns it. */
type Answer = string | number;

type PartName = "p1" | "p2";

/**
 * One puzzle input paired with its expected answer for one part. The input is
 * given inline, or as the name of a file in the day's directory.
 */
export type Example =
	| { output: Answer; input: string; file?: never }
	| { output: Answer; file: string; input?: never };

/**
 * What to check a part against: a bare expected answer, checked against the
 * day's Sample, or a list of Examples.
 */
type PartExpectation = Answer | Example[];

export interface RunTestsOptions {
	/** Expected answer for part one, or a list of Examples for it. */
	p1?: PartExpectation;
	/** Expected answer for part two, or a list of Examples for it. */
	p2?: PartExpectation;
	/**
	 * The day's directory. Defaults to the directory of the file that calls
	 * `runTests`.
	 */
	dir?: string;
}

/**
 * Registers the day's tests: a part with a bare expected answer is checked by
 * running the day's Solution against the day's Sample; a part with Examples
 * gets one test per Example; an omitted part is a todo test. Registration
 * happens synchronously; the returned promise resolves once it is done, so a
 * test file can `await runTests(...)`.
 */
export async function runTests(options: RunTestsOptions = {}): Promise<void> {
	const dir = path.resolve(options.dir ?? callerDirectory());
	describe(dayName(dir), () => {
		for (const part of ["p1", "p2"] as const) {
			const expectation = options[part];
			if (expectation === undefined) {
				test.todo(part);
			} else if (Array.isArray(expectation)) {
				for (const [index, example] of expectation.entries()) {
					const name =
						example.file === undefined
							? `${part} example ${index + 1}`
							: `${part} ${example.file}`;
					test(name, async () => {
						const run = await loadPart(dir, part);
						const input =
							example.file === undefined
								? example.input
								: readExampleFile(dir, part, example.file);
						expect(run(input)).toEqual(example.output);
					});
				}
			} else {
				test(part, async () => {
					const run = await loadPart(dir, part);
					expect(run(readSample(dir, part))).toEqual(expectation);
				});
			}
		}
	});
}

async function loadPart(
	dir: string,
	part: PartName,
): Promise<(input: string) => Answer> {
	const run = (await loadSolution(dir))[part];
	if (!run) {
		throw new Error(
			`The Solution in ${dir} does not define ${part}, but an expected answer was given for it.`,
		);
	}
	return run;
}

function dayName(dir: string): string {
	const day = /^day(\d+)$/.exec(path.basename(dir))?.[1];
	return day ? `day ${Number(day)}` : path.basename(dir);
}

function readSample(dir: string, part: PartName): string {
	const samplePath = path.join(dir, "sample.txt");
	let sample = "";
	try {
		sample = fs.readFileSync(samplePath, "utf8");
	} catch {
		// A missing Sample is reported below, like an empty one.
	}
	if (sample.trim().length === 0) {
		throw new Error(
			`An expected answer was given for ${part}, but this day has no Sample: ${samplePath} is missing or empty. Fill in the Sample, or give ${part} a list of Examples instead.`,
		);
	}
	return sample;
}

function readExampleFile(dir: string, part: PartName, file: string): string {
	const filePath = path.join(dir, file);
	try {
		return fs.readFileSync(filePath, "utf8");
	} catch {
		throw new Error(
			`An Example file for ${part} could not be read: ${filePath} is missing. Add the file to the day's directory, or give the Example its input inline.`,
		);
	}
}

async function loadSolution(dir: string): Promise<Solution> {
	const solutionPath = path.join(dir, "index.ts");
	// Import through vitest's module runner rather than natively: the Library
	// usually sits in node_modules, where vitest leaves it to Node, and Node
	// alone cannot resolve a Solution's extensionless or `@/` imports.
	const mod = await vi.importActual<{ default?: unknown }>(solutionPath);
	if (!isSolution(mod.default)) {
		throw new Error(
			`The Solution at ${solutionPath} must default-export { p1?: (input) => ..., p2?: (input) => ... }. Wrap the export in defineSolution from "@nbbaier/rudolph".`,
		);
	}
	return mod.default;
}

/** The directory of the file that called `runTests`, read from the call stack. */
function callerDirectory(): string {
	const original = Error.prepareStackTrace;
	let fileName: string | null | undefined;
	try {
		Error.prepareStackTrace = (_error, stack) => stack;
		const holder: { stack?: unknown } = {};
		Error.captureStackTrace(holder, runTests);
		const stack = holder.stack as NodeJS.CallSite[] | undefined;
		fileName = stack?.[0]?.getFileName();
	} finally {
		Error.prepareStackTrace = original;
	}
	if (!fileName) {
		throw new Error(
			"runTests could not find the day's directory from the call stack. Pass it explicitly: runTests({ dir: import.meta.dirname, ... }).",
		);
	}
	const filePath = fileName.startsWith("file:")
		? fileURLToPath(fileName)
		: fileName;
	return path.dirname(filePath);
}

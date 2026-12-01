import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test, vi } from "vitest";
import {
	ExampleFileNotFoundError,
	InvalidSolutionError,
	PartNotDefinedError,
} from "../errors";
import { readSample } from "./sample";
import { isSolution, type PartNumber, type Solution } from "./solution";

/** An expected answer for one part, as a Solution part returns it. */
type Answer = string | number;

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
		for (const number of ["1", "2"] as const) {
			const part = `p${number}` as const;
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
						const run = await loadPart(dir, number);
						const input =
							example.file === undefined
								? example.input
								: readExampleFile(dir, example.file);
						expect(run(input)).toEqual(example.output);
					});
				}
			} else {
				test(part, async () => {
					const run = await loadPart(dir, number);
					expect(run(readSample(path.join(dir, "sample.txt")))).toEqual(
						expectation,
					);
				});
			}
		}
	});
}

async function loadPart(
	dir: string,
	part: PartNumber,
): Promise<(input: string) => Answer> {
	const solution = await loadSolution(dir);
	const run = solution[`p${part}`];
	if (!run) {
		throw new PartNotDefinedError(solutionPath(dir), part);
	}
	// Called on the Solution, as the CLI does, so a part can use `this`.
	return (input) => run.call(solution, input);
}

function dayName(dir: string): string {
	const day = /^day(\d+)$/.exec(path.basename(dir))?.[1];
	return day ? `day ${Number(day)}` : path.basename(dir);
}

function readExampleFile(dir: string, file: string): string {
	const filePath = path.join(dir, file);
	try {
		return fs.readFileSync(filePath, "utf8");
	} catch {
		throw new ExampleFileNotFoundError(filePath);
	}
}

function solutionPath(dir: string): string {
	return path.join(dir, "index.ts");
}

async function loadSolution(dir: string): Promise<Solution> {
	// Import through vitest's module runner rather than natively: the Library
	// usually sits in node_modules, where vitest leaves it to Node, and Node
	// alone cannot resolve a Solution's extensionless or `@/` imports.
	const mod = await vi.importActual<{ default?: unknown }>(solutionPath(dir));
	if (!isSolution(mod.default)) {
		throw new InvalidSolutionError(solutionPath(dir));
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

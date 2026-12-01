import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test, vi } from "vitest";
import { isSolution, type Solution } from "./solution";

/** An expected answer for one part, as a Solution part returns it. */
type Answer = string | number;

type PartName = "p1" | "p2";

export interface RunTestsOptions {
	/** Expected answer for part one, checked against the day's Sample. */
	p1?: Answer;
	/** Expected answer for part two, checked against the day's Sample. */
	p2?: Answer;
	/**
	 * The day's directory. Defaults to the directory of the file that calls
	 * `runTests`.
	 */
	dir?: string;
}

/**
 * Registers the day's tests: each part with an expected answer is checked by
 * running the day's Solution against the day's Sample; an omitted part is a
 * todo test.
 */
export function runTests(options: RunTestsOptions = {}): void {
	const dir = path.resolve(options.dir ?? callerDirectory());
	describe(dayName(dir), () => {
		for (const part of ["p1", "p2"] as const) {
			const expected = options[part];
			if (expected === undefined) {
				test.todo(part);
			} else {
				test(part, async () => {
					const solution = await loadSolution(dir);
					const run = solution[part];
					if (!run) {
						throw new Error(
							`The Solution in ${dir} does not define ${part}, but an expected answer was given for it.`,
						);
					}
					expect(run(readSample(dir, part))).toEqual(expected);
				});
			}
		}
	});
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

import path from "node:path";
import { pathToFileURL } from "node:url";
import type { Command } from "commander";
import { z } from "zod";
import { getOutputDir } from "../env";
import {
	InputNotFoundError,
	InvalidPartError,
	InvalidSolutionError,
	NoConfiguredDayError,
	PartNotDefinedError,
	SolutionImportError,
	SolutionNotFoundError,
} from "../errors";
import { isSolution, type PartNumber } from "../lib/solution";
import { getDayPath, loadFile } from ".";
import { fileExists } from "./fs";

export const daySchema = z
	.string()
	.regex(/^\d{1,2}$/)
	.transform((val) => val.padStart(2, "0"));
export const yearSchema = z.string().regex(/^\d{4}$/);

/** A part to run or submit: one of the two, or both. */
export type Part = PartNumber | "both";

export function parsePart(value: string): Part {
	if (value === "1" || value === "2" || value === "both") {
		return value;
	}
	throw new InvalidPartError(value);
}

/** Number of puzzle days in a given Advent of Code year. */
export function getPuzzleDayLimit(year: string): number {
	return Number(year) >= 2025 ? 12 : 25;
}

/**
 * Latest day (within the year's puzzle limit) that has a Solution in the
 * output directory, or undefined if none are configured.
 */
export function getLatestConfiguredDay(
	year: string,
	outputDir?: string,
): string | undefined {
	const dir = outputDir ?? getOutputDir();
	for (let day = getPuzzleDayLimit(year); day >= 1; day--) {
		const padded = day.toString().padStart(2, "0");
		if (fileExists(buildDayPaths(year, padded, dir).solution)) {
			return padded;
		}
	}
	return undefined;
}

/** Parse an explicit day, or default to the latest configured day. */
export function resolveDay(
	dayArg: string | undefined,
	year: string,
	outputDir?: string,
): string {
	if (dayArg !== undefined) {
		return daySchema.parse(dayArg);
	}
	const latest = getLatestConfiguredDay(year, outputDir);
	if (!latest) {
		throw new NoConfiguredDayError(year, outputDir ?? getOutputDir());
	}
	return latest;
}

export function getDefaultDay(): string {
	return new Date().getDate().toString().padStart(2, "0");
}

export function getDefaultYear(): string {
	const now = new Date();
	const month = now.getMonth();
	const year = now.getFullYear();
	const defaultYear = month < 11 ? year - 1 : year;
	return process.env.AOC_YEAR ?? defaultYear.toString();
}

export interface DayYearOptions {
	outputDir?: string;
	force?: boolean;
	part?: Part;
}

/**
 * Adds optional [year] [day] arguments. When `defaultDay` is omitted, the day
 * argument has no default and should be resolved with `resolveDay`.
 */
export function withDayYearArguments(
	cmd: Command,
	defaultDay?: string,
): Command {
	cmd.argument("[year]", "Year (e.g., 2024)", getDefaultYear());
	if (defaultDay === undefined) {
		cmd.argument("[day]", "Day number (default: latest configured day)");
	} else {
		cmd.argument("[day]", "Day number (1-25)", defaultDay);
	}
	return cmd.option(
		"-o, --output-dir <dir>",
		"Output directory for generated files",
	);
}

export function buildDayPaths(year: string, day: string, outputDir?: string) {
	const dir = outputDir ?? getOutputDir();
	const dayPath = getDayPath(year, day, dir);
	const dayName = path.basename(dayPath);
	return {
		dayPath,
		solution: path.resolve(dayPath, "index.ts"),
		puzzle: path.resolve(dayPath, "puzzle.md"),
		test: path.resolve(dayPath, `${dayName}.test.ts`),
		sample: path.resolve(dayPath, "sample.txt"),
		input: path.resolve(dayPath, "input.txt"),
		scratch: path.resolve(dayPath, "scratch.ts"),
	};
}

export interface RunResult {
	p1?: string | number;
	p2?: string | number;
	elapsedMs: number;
}

/**
 * Loads the Solution at `solutionPath` and runs the requested parts against
 * the input. With `part` "both", parts the Solution does not define are
 * skipped; requesting a single undefined part is an error.
 */
export async function executeSolution(
	solutionPath: string,
	inputPath: string,
	part: Part = "both",
): Promise<RunResult> {
	if (!fileExists(solutionPath)) {
		throw new SolutionNotFoundError(solutionPath);
	}

	if (!fileExists(inputPath)) {
		throw new InputNotFoundError(inputPath);
	}

	let mod: { default?: unknown };
	try {
		mod = await import(pathToFileURL(solutionPath).href);
	} catch (e) {
		throw new SolutionImportError(
			solutionPath,
			e instanceof Error ? e : undefined,
		);
	}

	const solution = mod.default;
	if (!isSolution(solution)) {
		throw new InvalidSolutionError(solutionPath);
	}
	if (part !== "both" && !solution[`p${part}`]) {
		throw new PartNotDefinedError(solutionPath, part);
	}

	const input = loadFile(inputPath);
	const start = performance.now();
	let p1: string | number | undefined;
	let p2: string | number | undefined;
	if (part === "1" || part === "both") {
		p1 = solution.p1?.(input);
	}
	if (part === "2" || part === "both") {
		p2 = solution.p2?.(input);
	}
	const end = performance.now();
	return { p1, p2, elapsedMs: end - start };
}

export async function runSolution(
	solutionPath: string,
	inputPath: string,
	showTiming: boolean,
	part: Part = "both",
): Promise<void> {
	const { p1, p2, elapsedMs } = await executeSolution(
		solutionPath,
		inputPath,
		part,
	);
	console.log({
		...(p1 === undefined ? {} : { p1 }),
		...(p2 === undefined ? {} : { p2 }),
	});
	if (showTiming) {
		console.log(`\nTime: ${elapsedMs.toFixed(2)}ms`);
	}
}

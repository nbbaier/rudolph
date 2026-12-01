import path from "node:path";
import { pathToFileURL } from "node:url";
import type { Command } from "commander";
import { z } from "zod";
import { getOutputDir } from "../env";
import {
	InputNotFoundError,
	InvalidPartError,
	InvalidRunnerError,
	NoConfiguredDayError,
	RunnerImportError,
	RunnerNotFoundError,
} from "../errors";
import { getDayPath, loadFile } from ".";
import { fileExists, isBun } from "./runtime";

export const daySchema = z
	.string()
	.regex(/^\d{1,2}$/)
	.transform((val) => val.padStart(2, "0"));
export const yearSchema = z.string().regex(/^\d{4}$/);

export type Part = "1" | "2" | "both";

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
 * Latest day (within the year's puzzle limit) that has a runner in the
 * output directory, or undefined if none are configured.
 */
export function getLatestConfiguredDay(
	year: string,
	outputDir?: string,
): string | undefined {
	const dir = outputDir ?? getOutputDir();
	for (let day = getPuzzleDayLimit(year); day >= 1; day--) {
		const padded = day.toString().padStart(2, "0");
		if (fileExists(buildDayPaths(year, padded, dir).runner)) {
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
	return {
		dayPath,
		runner: path.resolve(dayPath, "index.ts"),
		puzzle: path.resolve(dayPath, "puzzle.md"),
		test: path.resolve(dayPath, `day${day}.test.ts`),
		sample: path.resolve(dayPath, "sample.txt"),
		input: path.resolve(dayPath, "input.txt"),
		scratch: path.resolve(dayPath, "scratch.ts"),
	};
}

export interface RunnerModule {
	default: {
		p1: (input: string) => string | number;
		p2: (input: string) => string | number;
	};
}

export interface RunResult {
	p1?: string | number;
	p2?: string | number;
	elapsedMs: number;
}

function isValidRunner(mod: unknown): mod is RunnerModule {
	if (!mod || typeof mod !== "object") return false;
	const m = mod as Record<string, unknown>;
	if (!m.default || typeof m.default !== "object") return false;
	const def = m.default as Record<string, unknown>;
	return typeof def.p1 === "function" && typeof def.p2 === "function";
}

async function importRunner(runnerPath: string): Promise<unknown> {
	const runnerUrl = pathToFileURL(runnerPath).href;
	if (isBun) {
		return import(runnerUrl);
	}

	const { tsImport } = await import("tsx/esm/api");
	const mod: unknown = await tsImport(runnerUrl, import.meta.url);
	// tsx treats .ts files as CommonJS in workspaces without type: "module".
	// Node's CJS namespace then wraps the transpiled default export once more.
	if (
		!isValidRunner(mod) &&
		mod &&
		typeof mod === "object" &&
		"default" in mod &&
		isValidRunner(mod.default)
	) {
		return mod.default;
	}
	return mod;
}

export async function executeRunner(
	runnerPath: string,
	inputPath: string,
	part: "1" | "2" | "both" = "both",
): Promise<RunResult> {
	if (!fileExists(runnerPath)) {
		throw new RunnerNotFoundError(runnerPath);
	}

	if (!fileExists(inputPath)) {
		throw new InputNotFoundError(inputPath);
	}

	let mod: unknown;
	try {
		mod = await importRunner(runnerPath);
	} catch (e) {
		throw new RunnerImportError(runnerPath, e instanceof Error ? e : undefined);
	}

	if (!isValidRunner(mod)) {
		throw new InvalidRunnerError(runnerPath);
	}

	const runner = mod.default;
	const input = loadFile(inputPath);
	const start = performance.now();
	let p1: string | number | undefined;
	let p2: string | number | undefined;
	if (part === "1" || part === "both") {
		p1 = runner.p1(input);
	}
	if (part === "2" || part === "both") {
		p2 = runner.p2(input);
	}
	const end = performance.now();
	return { p1, p2, elapsedMs: end - start };
}

export async function runSolution(
	runnerPath: string,
	inputPath: string,
	showTiming: boolean,
	part: "1" | "2" | "both" = "both",
): Promise<void> {
	const result = await executeRunner(runnerPath, inputPath, part);
	if (part === "both") {
		console.log({ p1: result.p1, p2: result.p2 });
	} else if (part === "1") {
		console.log({ p1: result.p1 });
	} else {
		console.log({ p2: result.p2 });
	}
	if (showTiming) {
		console.log(`\nTime: ${result.elapsedMs.toFixed(2)}ms`);
	}
}

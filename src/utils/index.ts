import fs from "node:fs";
import path from "node:path";
import { getOutputDir } from "../env";
import { ensureDirectory, fileExists, writeFile } from "./runtime";

const SOLUTION_TEMPLATE = `import { defineSolution } from "@nbbaier/rudolph";

function p1(_input: string): number | string {
	return 0;
}

function p2(_input: string): number | string {
	return 0;
}

export default defineSolution({ p1, p2 });
`;

export function loadFile(filePath: string) {
	return fs.readFileSync(filePath).toString();
}

export function getDayPath(
	year: string,
	day: string,
	outputDir?: string,
): string {
	const dir = outputDir ?? getOutputDir();
	return path.join(dir, year, `day${day.padStart(2, "0")}`);
}

const TEST_TEMPLATE = `import { runTests } from "@nbbaier/rudolph/test";

await runTests({});
`;

export async function createSolutionFile(targetPath: string): Promise<void> {
	await writeFile(targetPath, SOLUTION_TEMPLATE);
}

/** Where a day's locally written files go. */
export interface DayFilePaths {
	solution: string;
	sample: string;
	test: string;
}

/**
 * Writes a day's Solution, empty Sample and test file. An existing day (one
 * with a Solution) is left alone unless `force` is set. Returns whether the
 * files were written.
 */
export async function writeDayFiles(
	paths: DayFilePaths,
	force: boolean,
): Promise<boolean> {
	if (fileExists(paths.solution) && !force) {
		return false;
	}
	await ensureDirectory(paths.solution);
	await createSolutionFile(paths.solution);
	await writeFile(paths.sample, "");
	await writeFile(paths.test, TEST_TEMPLATE);
	return true;
}

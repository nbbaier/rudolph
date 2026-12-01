import fs from "node:fs";
import { NoSampleError } from "../errors";
import type { DayYearOptions } from "../utils/cli-helpers";
import { buildDayPaths, runSolution } from "../utils/cli-helpers";

export type RunTarget = "sample" | "input";

function hasSample(samplePath: string): boolean {
	try {
		return fs.readFileSync(samplePath, "utf8").trim().length > 0;
	} catch {
		return false;
	}
}

export async function runCommand(
	year: string,
	day: string,
	target: RunTarget,
	outputDir?: string,
	part: DayYearOptions["part"] = "both",
): Promise<void> {
	const paths = buildDayPaths(year, day, outputDir);
	if (target === "sample" && !hasSample(paths.sample)) {
		throw new NoSampleError(paths.sample, paths.test);
	}
	const inputPath = target === "sample" ? paths.sample : paths.input;
	await runSolution(paths.solution, inputPath, true, part);
}

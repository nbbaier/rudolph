import fs from "node:fs";
import path from "node:path";
import { getOutputDir } from "../env";
import { writeFile } from "./runtime";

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

export async function createSolutionFile(targetPath: string): Promise<void> {
	await writeFile(targetPath, SOLUTION_TEMPLATE);
}

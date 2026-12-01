import { writeDayFiles } from "../utils";
import { buildDayPaths } from "../utils/cli-helpers";
import { downloadInput, downloadPuzzle } from "../utils/download";

export async function setupCommand(
	year: string,
	day: string,
	force: boolean,
	outputDir?: string,
): Promise<void> {
	const paths = buildDayPaths(year, day, outputDir);

	if (!(await writeDayFiles(paths, force))) {
		console.log(
			`Day exists: ${year} day ${day} (use --force to re-setup; this may overwrite files)`,
		);
		return;
	}

	console.log(`Set up: ${year} day ${day}; downloading input and puzzle`);

	await downloadInput(year, day, outputDir);
	await downloadPuzzle(year, day, outputDir);
	console.log("Setup complete (sample data is empty by default)");
}

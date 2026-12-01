import fs from "node:fs";
import { NoSampleError } from "../errors";

/**
 * Reads the day's Sample. A missing or empty Sample means the day has none,
 * reported as a `NoSampleError` that points to the Examples in `testPath`.
 * Internal: shared by `run sample` and `runTests`.
 */
export function readSample(samplePath: string, testPath?: string): string {
	let sample = "";
	try {
		sample = fs.readFileSync(samplePath, "utf8");
	} catch {
		// A missing Sample is reported below, like an empty one.
	}
	if (sample.trim().length === 0) {
		throw new NoSampleError(samplePath, testPath);
	}
	return sample;
}

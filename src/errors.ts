import type { PartNumber } from "./lib/solution";

export class RudolphError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "RudolphError";
	}
}

export class MissingSessionError extends RudolphError {
	constructor() {
		super("AOC_SESSION not found. Add it to your .env file.");
		this.name = "MissingSessionError";
	}
}

export class DownloadError extends RudolphError {
	constructor(
		message: string,
		public readonly statusCode?: number,
	) {
		super(message);
		this.name = "DownloadError";
	}
}

export class InvalidSessionError extends RudolphError {
	constructor() {
		super(
			"Your AOC_SESSION may be invalid or expired. Please update it in your .env file.",
		);
		this.name = "InvalidSessionError";
	}
}

export class SolutionNotFoundError extends RudolphError {
	constructor(path: string) {
		super(`Solution not found at ${path}. Have you run "rudolph setup"?`);
		this.name = "SolutionNotFoundError";
	}
}

export class InvalidSolutionError extends RudolphError {
	constructor(path: string) {
		super(
			`Solution at ${path} must default-export { p1?: (input) => ..., p2?: (input) => ... }. Wrap the export in defineSolution from "@nbbaier/rudolph" to have it type-checked.`,
		);
		this.name = "InvalidSolutionError";
	}
}

export class PartNotDefinedError extends RudolphError {
	constructor(path: string, part: PartNumber) {
		super(`Solution at ${path} does not define p${part}.`);
		this.name = "PartNotDefinedError";
	}
}

export class InputNotFoundError extends RudolphError {
	constructor(path: string) {
		super(
			`Input file not found at ${path}. Have you run "rudolph setup" or filled in the sample?`,
		);
		this.name = "InputNotFoundError";
	}
}

export class SolutionImportError extends RudolphError {
	constructor(path: string, cause?: Error) {
		super(
			`Failed to import Solution at ${path}. Ensure it compiles correctly.${cause ? ` Error: ${cause.message}` : ""}`,
		);
		this.name = "SolutionImportError";
	}
}

export class InvalidPartError extends RudolphError {
	constructor(part: string) {
		super(`Invalid part "${part}". Expected 1, 2, or both.`);
		this.name = "InvalidPartError";
	}
}

export class NoConfiguredDayError extends RudolphError {
	constructor(year: string, dir: string) {
		super(
			`No configured days found for ${year} in ${dir}. Pass a day explicitly or run "rudolph setup ${year} <day>".`,
		);
		this.name = "NoConfiguredDayError";
	}
}

export class NoSampleError extends RudolphError {
	constructor(samplePath: string, testPath?: string) {
		super(
			`This day has no Sample: ${samplePath} is missing or empty. Fill in the Sample, or test the Solution against Examples${testPath ? ` in ${testPath}` : " instead"}.`,
		);
		this.name = "NoSampleError";
	}
}

export class ExampleFileNotFoundError extends RudolphError {
	constructor(filePath: string) {
		super(
			`Example file not found at ${filePath}. Add the file to the day's directory, or give the Example its input inline.`,
		);
		this.name = "ExampleFileNotFoundError";
	}
}

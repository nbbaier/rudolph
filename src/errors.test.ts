import { describe, expect, test } from "bun:test";
import {
	DownloadError,
	ExampleFileNotFoundError,
	InputNotFoundError,
	InvalidSessionError,
	InvalidSolutionError,
	MissingSessionError,
	NoSampleError,
	PartNotDefinedError,
	RudolphError,
	SolutionImportError,
	SolutionNotFoundError,
} from "./errors";

describe("RudolphError", () => {
	test("extends Error", () => {
		const error = new RudolphError("test message");
		expect(error).toBeInstanceOf(Error);
		expect(error).toBeInstanceOf(RudolphError);
	});

	test("sets correct name", () => {
		const error = new RudolphError("test");
		expect(error.name).toBe("RudolphError");
	});

	test("sets correct message", () => {
		const error = new RudolphError("custom message");
		expect(error.message).toBe("custom message");
	});
});

describe("MissingSessionError", () => {
	test("extends RudolphError", () => {
		const error = new MissingSessionError();
		expect(error).toBeInstanceOf(RudolphError);
	});

	test("has correct name", () => {
		const error = new MissingSessionError();
		expect(error.name).toBe("MissingSessionError");
	});

	test("has helpful message", () => {
		const error = new MissingSessionError();
		expect(error.message).toContain("AOC_SESSION");
		expect(error.message).toContain(".env");
	});
});

describe("DownloadError", () => {
	test("extends RudolphError", () => {
		const error = new DownloadError("failed");
		expect(error).toBeInstanceOf(RudolphError);
	});

	test("has correct name", () => {
		const error = new DownloadError("failed");
		expect(error.name).toBe("DownloadError");
	});

	test("stores status code", () => {
		const error = new DownloadError("not found", 404);
		expect(error.statusCode).toBe(404);
	});

	test("status code is optional", () => {
		const error = new DownloadError("generic error");
		expect(error.statusCode).toBeUndefined();
	});
});

describe("InvalidSessionError", () => {
	test("extends RudolphError", () => {
		const error = new InvalidSessionError();
		expect(error).toBeInstanceOf(RudolphError);
	});

	test("has correct name", () => {
		const error = new InvalidSessionError();
		expect(error.name).toBe("InvalidSessionError");
	});

	test("mentions session and .env", () => {
		const error = new InvalidSessionError();
		expect(error.message).toContain("AOC_SESSION");
		expect(error.message).toContain(".env");
	});
});

describe("SolutionNotFoundError", () => {
	test("extends RudolphError", () => {
		const error = new SolutionNotFoundError("/path/to/solution");
		expect(error).toBeInstanceOf(RudolphError);
	});

	test("has correct name", () => {
		const error = new SolutionNotFoundError("/path/to/solution");
		expect(error.name).toBe("SolutionNotFoundError");
	});

	test("includes path and setup hint", () => {
		const error = new SolutionNotFoundError("/my/solution.ts");
		expect(error.message).toContain("/my/solution.ts");
		expect(error.message).toContain("rudolph setup");
	});
});

describe("InvalidSolutionError", () => {
	test("extends RudolphError", () => {
		const error = new InvalidSolutionError("/path/to/solution");
		expect(error).toBeInstanceOf(RudolphError);
	});

	test("has correct name", () => {
		const error = new InvalidSolutionError("/path/to/solution");
		expect(error.name).toBe("InvalidSolutionError");
	});

	test("includes path and expected export format", () => {
		const error = new InvalidSolutionError("/my/solution.ts");
		expect(error.message).toContain("Solution at /my/solution.ts");
		expect(error.message).toContain("defineSolution");
		expect(error.message).toContain("p1");
		expect(error.message).toContain("p2");
	});
});

describe("InputNotFoundError", () => {
	test("extends RudolphError", () => {
		const error = new InputNotFoundError("/path/to/input");
		expect(error).toBeInstanceOf(RudolphError);
	});

	test("has correct name", () => {
		const error = new InputNotFoundError("/path/to/input");
		expect(error.name).toBe("InputNotFoundError");
	});

	test("includes path and setup hint", () => {
		const error = new InputNotFoundError("/my/input.txt");
		expect(error.message).toContain("/my/input.txt");
		expect(error.message).toContain("rudolph setup");
	});
});

describe("SolutionImportError", () => {
	test("extends RudolphError", () => {
		const error = new SolutionImportError("/path/to/solution");
		expect(error).toBeInstanceOf(RudolphError);
	});

	test("has correct name", () => {
		const error = new SolutionImportError("/path/to/solution");
		expect(error.name).toBe("SolutionImportError");
	});

	test("includes path", () => {
		const error = new SolutionImportError("/my/solution.ts");
		expect(error.message).toContain("/my/solution.ts");
	});

	test("includes cause error message when provided", () => {
		const cause = new Error("syntax error");
		const error = new SolutionImportError("/my/solution.ts", cause);
		expect(error.message).toContain("syntax error");
	});

	test("works without cause", () => {
		const error = new SolutionImportError("/my/solution.ts");
		expect(error.message).toContain("Failed to import");
	});
});

describe("PartNotDefinedError", () => {
	test("extends RudolphError", () => {
		expect(new PartNotDefinedError("/my/solution.ts", "2")).toBeInstanceOf(
			RudolphError,
		);
	});

	test("names the Solution and the missing part", () => {
		const error = new PartNotDefinedError("/my/solution.ts", "2");
		expect(error.name).toBe("PartNotDefinedError");
		expect(error.message).toBe(
			"Solution at /my/solution.ts does not define p2.",
		);
	});
});

describe("ExampleFileNotFoundError", () => {
	test("is a RudolphError naming the missing file", () => {
		const error = new ExampleFileNotFoundError("/day01/small.txt");
		expect(error).toBeInstanceOf(RudolphError);
		expect(error.name).toBe("ExampleFileNotFoundError");
		expect(error.message).toContain("/day01/small.txt");
	});
});

describe("NoSampleError", () => {
	test("points to the test file's Examples when given one", () => {
		const error = new NoSampleError(
			"/day01/sample.txt",
			"/day01/day01.test.ts",
		);
		expect(error).toBeInstanceOf(RudolphError);
		expect(error.message).toContain("Examples in /day01/day01.test.ts");
	});

	test("points to Examples in general without a test file", () => {
		const error = new NoSampleError("/day01/sample.txt");
		expect(error.message).toContain("Examples instead");
	});
});

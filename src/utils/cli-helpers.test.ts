import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { InvalidPartError, NoConfiguredDayError } from "../errors";
import {
	buildDayPaths,
	daySchema,
	getDefaultDay,
	getDefaultYear,
	getLatestConfiguredDay,
	getPuzzleDayLimit,
	parsePart,
	resolveDay,
	yearSchema,
} from "./cli-helpers";

describe("daySchema", () => {
	test("accepts single digit day", () => {
		expect(daySchema.parse("1")).toBe("01");
		expect(daySchema.parse("5")).toBe("05");
		expect(daySchema.parse("9")).toBe("09");
	});

	test("accepts double digit day", () => {
		expect(daySchema.parse("10")).toBe("10");
		expect(daySchema.parse("25")).toBe("25");
		expect(daySchema.parse("01")).toBe("01");
	});

	test("pads single digit to two digits", () => {
		expect(daySchema.parse("1")).toBe("01");
		expect(daySchema.parse("9")).toBe("09");
	});

	test("rejects non-numeric strings", () => {
		expect(() => daySchema.parse("abc")).toThrow();
		expect(() => daySchema.parse("1a")).toThrow();
	});

	test("rejects three digit numbers", () => {
		expect(() => daySchema.parse("100")).toThrow();
	});

	test("rejects empty string", () => {
		expect(() => daySchema.parse("")).toThrow();
	});
});

describe("yearSchema", () => {
	test("accepts four digit year", () => {
		expect(yearSchema.parse("2024")).toBe("2024");
		expect(yearSchema.parse("2015")).toBe("2015");
		expect(yearSchema.parse("1999")).toBe("1999");
	});

	test("rejects three digit year", () => {
		expect(() => yearSchema.parse("999")).toThrow();
	});

	test("rejects five digit year", () => {
		expect(() => yearSchema.parse("20240")).toThrow();
	});

	test("rejects non-numeric strings", () => {
		expect(() => yearSchema.parse("abcd")).toThrow();
		expect(() => yearSchema.parse("202a")).toThrow();
	});

	test("rejects empty string", () => {
		expect(() => yearSchema.parse("")).toThrow();
	});
});

describe("getDefaultDay", () => {
	test("returns current day padded to two digits", () => {
		const result = getDefaultDay();
		const expected = new Date().getDate().toString().padStart(2, "0");
		expect(result).toBe(expected);
	});

	test("returns string of length 2", () => {
		const result = getDefaultDay();
		expect(result.length).toBe(2);
	});
});

describe("getDefaultYear", () => {
	const originalEnv = process.env.AOC_YEAR;

	afterEach(() => {
		if (originalEnv !== undefined) {
			process.env.AOC_YEAR = originalEnv;
		} else {
			delete process.env.AOC_YEAR;
		}
	});

	test("returns AOC_YEAR if set", () => {
		process.env.AOC_YEAR = "2020";
		expect(getDefaultYear()).toBe("2020");
	});

	test("returns four digit string", () => {
		delete process.env.AOC_YEAR;
		const result = getDefaultYear();
		expect(result.length).toBe(4);
		expect(/^\d{4}$/.test(result)).toBe(true);
	});
});

describe("buildDayPaths", () => {
	test("builds correct paths with default output dir", () => {
		const paths = buildDayPaths("2024", "05", "./solutions");

		expect(paths.dayPath).toContain("solutions/2024/day05");
		expect(paths.solution).toContain("solutions/2024/day05/index.ts");
		expect(paths.puzzle).toContain("solutions/2024/day05/puzzle.md");
		expect(paths.test).toContain("solutions/2024/day05/day05.test.ts");
		expect(paths.sample).toContain("solutions/2024/day05/sample.txt");
		expect(paths.input).toContain("solutions/2024/day05/input.txt");
		expect(paths.scratch).toContain("solutions/2024/day05/scratch.ts");
	});

	test("builds correct paths with custom output dir", () => {
		const paths = buildDayPaths("2023", "25", "/custom/path");

		expect(paths.dayPath).toBe("/custom/path/2023/day25");
		expect(paths.solution).toBe("/custom/path/2023/day25/index.ts");
		expect(paths.puzzle).toBe("/custom/path/2023/day25/puzzle.md");
	});

	test("zero-pads the day in the directory and the test file name", () => {
		const paths = buildDayPaths("2024", "1", "./aoc");

		expect(paths.dayPath).toContain("day01");
		expect(paths.test).toEndWith("day01/day01.test.ts");
	});
});

describe("parsePart", () => {
	test("accepts 1, 2, and both", () => {
		expect(parsePart("1")).toBe("1");
		expect(parsePart("2")).toBe("2");
		expect(parsePart("both")).toBe("both");
	});

	test("rejects anything else", () => {
		for (const value of ["3", "0", "", "Both", "1,2"]) {
			expect(() => parsePart(value)).toThrow(InvalidPartError);
		}
	});
});

describe("getPuzzleDayLimit", () => {
	test("is 25 for 2015-2024", () => {
		expect(getPuzzleDayLimit("2015")).toBe(25);
		expect(getPuzzleDayLimit("2024")).toBe(25);
	});

	test("is 12 from 2025 onward", () => {
		expect(getPuzzleDayLimit("2025")).toBe(12);
		expect(getPuzzleDayLimit("2026")).toBe(12);
	});
});

describe("latest configured day", () => {
	let dir: string;

	function configure(year: string, day: string) {
		const dayDir = path.join(dir, year, `day${day}`);
		fs.mkdirSync(dayDir, { recursive: true });
		fs.writeFileSync(path.join(dayDir, "index.ts"), "");
	}

	beforeEach(() => {
		dir = fs.mkdtempSync(path.join(os.tmpdir(), "rudolph-days-"));
	});

	afterEach(() => {
		fs.rmSync(dir, { recursive: true, force: true });
	});

	test("returns the greatest day with a Solution", () => {
		configure("2024", "01");
		configure("2024", "11");
		configure("2024", "03");
		expect(getLatestConfiguredDay("2024", dir)).toBe("11");
	});

	test("ignores day folders without a Solution", () => {
		configure("2025", "05");
		fs.mkdirSync(path.join(dir, "2025", "day06"), { recursive: true });
		expect(getLatestConfiguredDay("2025", dir)).toBe("05");
	});

	test("respects the year's puzzle-day limit", () => {
		configure("2025", "12");
		configure("2025", "29");
		expect(getLatestConfiguredDay("2025", dir)).toBe("12");
	});

	test("returns undefined when nothing is configured", () => {
		expect(getLatestConfiguredDay("2025", dir)).toBeUndefined();
	});

	test("resolveDay prefers an explicit day", () => {
		configure("2024", "11");
		expect(resolveDay("3", "2024", dir)).toBe("03");
	});

	test("resolveDay falls back to the latest configured day", () => {
		configure("2024", "11");
		expect(resolveDay(undefined, "2024", dir)).toBe("11");
	});

	test("resolveDay throws when nothing is configured", () => {
		expect(() => resolveDay(undefined, "2024", dir)).toThrow(
			NoConfiguredDayError,
		);
	});
});

import { describe, expect, test } from "bun:test";
import { blocks, charGrid, ints, lines } from "./index";

describe("lines", () => {
	test("ignores the trailing newline", () => {
		expect(lines("abc\ndef\n")).toEqual(["abc", "def"]);
	});

	test("keeps input without a trailing newline whole", () => {
		expect(lines("abc\ndef")).toEqual(["abc", "def"]);
	});

	test("keeps leading whitespace and interior blank lines", () => {
		expect(lines("    [D]\n\nmove 1\n")).toEqual(["    [D]", "", "move 1"]);
	});

	test("handles CRLF line endings", () => {
		expect(lines("a\r\nb\r\n")).toEqual(["a", "b"]);
	});

	test("returns no lines for empty input", () => {
		expect(lines("")).toEqual([]);
		expect(lines("\n")).toEqual([]);
	});
});

describe("blocks", () => {
	test("splits on blank lines and returns each block as a string", () => {
		expect(blocks("1000\n2000\n\n3000\n\n4000\n5000\n")).toEqual([
			"1000\n2000",
			"3000",
			"4000\n5000",
		]);
	});

	test("returns blocks that other parsers accept", () => {
		const [rules, updates] = blocks("47|53\n97|13\n\n75,47,61\n");
		expect(lines(rules ?? "")).toEqual(["47|53", "97|13"]);
		expect(lines(updates ?? "")).toEqual(["75,47,61"]);
	});

	test("handles CRLF line endings", () => {
		expect(blocks("a\r\nb\r\n\r\nc\r\n")).toEqual(["a\r\nb", "c"]);
	});

	test("returns no blocks for empty input", () => {
		expect(blocks("")).toEqual([]);
	});
});

describe("ints", () => {
	test("reads signed values", () => {
		expect(ints("p=-3,4 v=3,-73")).toEqual([-3, 4, 3, -73]);
	});

	test("reads a hyphenated range as two positive numbers", () => {
		expect(ints("3-5")).toEqual([3, 5]);
		expect(ints("2-4,6-8")).toEqual([2, 4, 6, 8]);
	});

	test("handles mixed delimiters", () => {
		expect(ints("Game 12: 3 blue; x=10, y=-2..15 -> 7")).toEqual([
			12, 3, 10, -2, 15, 7,
		]);
	});

	test("returns no integers when there are none", () => {
		expect(ints("no numbers - here")).toEqual([]);
	});
});

describe("charGrid", () => {
	test("returns rows of single characters, ignoring the trailing newline", () => {
		expect(charGrid("#.\n.#\n")).toEqual([
			["#", "."],
			[".", "#"],
		]);
	});

	test("returns an empty grid for empty input", () => {
		expect(charGrid("")).toEqual([]);
	});
});

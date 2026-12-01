import { describe, expect, test } from "bun:test";
import { defineSolution, type Solution } from "./index";

describe("defineSolution", () => {
	test("returns the Solution it is given", () => {
		const solution = { p1: (input: string) => input.length, p2: () => "two" };
		expect(defineSolution(solution)).toBe(solution);
	});

	test("accepts a Solution that defines only part one", () => {
		const solution = defineSolution({ p1: () => 1 });
		expect(solution.p1?.("")).toBe(1);
		expect(solution.p2).toBeUndefined();
	});

	test("accepts a Solution that defines only part two", () => {
		const solution: Solution = defineSolution({ p2: () => "answer" });
		expect(solution.p1).toBeUndefined();
		expect(solution.p2?.("")).toBe("answer");
	});

	test("rejects a malformed Solution at type level", () => {
		// @ts-expect-error parts are named p1 and p2
		defineSolution({ part1: () => 1 });
		// @ts-expect-error a part must return a string or number
		defineSolution({ p1: () => true });
		// @ts-expect-error a part must take the input string
		defineSolution({ p1: (input: number) => input });
	});
});

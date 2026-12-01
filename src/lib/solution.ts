/** Which of a puzzle's two parts: its Solution exposes part `n` as `p${n}`. */
export type PartNumber = "1" | "2";

/** One part of a Solution: takes the puzzle input and returns its answer. */
type Part = (input: string) => string | number;

/**
 * The code a Project holds for one day's puzzle, default-exported from the
 * day's module. Either part may be omitted until it is written.
 */
export interface Solution {
	p1?: Part;
	p2?: Part;
}

/** Returns the Solution unchanged; exists so a malformed export fails type checking. */
export function defineSolution(solution: Solution): Solution {
	return solution;
}

/** Whether a value satisfies the Solution contract at runtime. Internal. */
export function isSolution(value: unknown): value is Solution {
	if (!value || typeof value !== "object") return false;
	const { p1, p2 } = value as Record<string, unknown>;
	return (
		(p1 === undefined || typeof p1 === "function") &&
		(p2 === undefined || typeof p2 === "function")
	);
}

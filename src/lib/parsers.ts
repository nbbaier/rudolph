const TRAILING_NEWLINES = /(?:\r?\n)+$/;

/** Splits the input into lines, ignoring the trailing newline. */
export function lines(input: string): string[] {
	const body = input.replace(TRAILING_NEWLINES, "");
	return body === "" ? [] : body.split(/\r?\n/);
}

/** Returns the input as rows of single characters. */
export function charGrid(input: string): string[][] {
	return lines(input).map((line) => [...line]);
}

/** A hyphen is a sign only when it does not directly follow a digit. */
const INTEGER = /(?<!\d)-?\d+/g;

/** Returns every integer in the input, in order. */
export function ints(input: string): number[] {
	return Array.from(input.matchAll(INTEGER), (match) => Number(match[0]));
}

/** Splits the input on blank lines, returning each block as a string. */
export function blocks(input: string): string[] {
	const body = input.replace(TRAILING_NEWLINES, "");
	return body === "" ? [] : body.split(/\r?\n(?:[ \t]*\r?\n)+/);
}

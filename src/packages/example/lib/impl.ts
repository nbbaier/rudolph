/** Internal: not importable from outside the package. */
export function normalize(name: string): string {
	const trimmed = name.trim().replace(/\s+/g, " ");
	return trimmed === "" ? "stranger" : trimmed;
}

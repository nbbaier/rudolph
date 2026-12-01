// The CLI runs only on Bun (ADR 0001). Its shebang already asks for Bun, but
// `node dist/index.mjs` (or a tool that ignores the shebang) bypasses it, so
// say so plainly instead of failing later with a confusing error. Imported
// first by the CLI entry so it runs before anything else.
if (typeof Bun === "undefined") {
	console.error(
		"rudolph requires Bun (https://bun.sh). Install Bun, then run it with `bunx rudolph` or through your Project's `bun run` scripts.",
	);
	process.exit(1);
}

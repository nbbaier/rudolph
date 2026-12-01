import { defineConfig } from "tsdown";

// Only the CLI build cleans, and tsdown runs every config's clean once before
// any build starts, so neither build can remove the other's output: the CLI's
// clean of dist/ happens before the Library writes dist/lib, and the Library
// build never cleans.
export default defineConfig([
	{
		// The CLI, reachable only through the `bin` entry.
		entry: ["src/index.ts"],
		format: ["esm"],
		outDir: "dist",
		clean: true,
		dts: false,
		banner: {
			js: "#!/usr/bin/env bun",
		},
	},
	{
		// The Library, the Package's main export. Built on its own so it never
		// pulls in CLI code.
		// The test entry is its own subpath so the main entry never imports vitest.
		entry: { index: "src/lib/index.ts", test: "src/lib/test.ts" },
		format: ["esm"],
		outDir: "dist/lib",
		clean: false,
		dts: true,
	},
]);

import { defineConfig } from "tsdown";

export default defineConfig([
	{
		// The CLI, reachable only through the `bin` entry.
		entry: ["src/index.ts"],
		format: ["esm"],
		outDir: "dist",
		clean: true,
		shims: true,
		dts: false,
		banner: {
			js: "#!/usr/bin/env bun",
		},
	},
	{
		// The Library, the Package's main export. Built on its own so it never
		// pulls in CLI code.
		entry: { index: "src/lib/index.ts" },
		format: ["esm"],
		outDir: "dist/lib",
		clean: true,
		dts: true,
	},
]);

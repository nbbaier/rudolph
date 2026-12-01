import fs from "node:fs";
import path from "node:path";
import rudolphPkg from "../../../package.json";
import type { InitContext } from "./context";
import { getVersion } from "./registry";
import { toValidName } from "./validation";

const DEV_DEP_FALLBACKS = {
	"@nbbaier/rudolph": rudolphPkg.version,
	typescript: rudolphPkg.devDependencies.typescript.replace(/^[\^~]/, ""),
	"@types/node": rudolphPkg.devDependencies["@types/node"].replace(
		/^[\^~]/,
		"",
	),
	"@types/bun": rudolphPkg.devDependencies["@types/bun"].replace(/^[\^~]/, ""),
	vitest: rudolphPkg.devDependencies.vitest.replace(/^[\^~]/, ""),
} as const;

export async function scaffold(
	ctx: Pick<
		InitContext,
		| "cwd"
		| "projectName"
		| "aocSession"
		| "aocYear"
		| "aocUserAgent"
		| "dryRun"
		| "tasks"
		| "exit"
		| "solutionsDir"
	>,
) {
	const { projectName, cwd, aocSession, aocYear, aocUserAgent, solutionsDir } =
		ctx;

	if (!projectName || !cwd || !aocYear || !solutionsDir) {
		ctx.exit(1);
	}

	ctx.tasks.push({
		pending: "Scaffold Project",
		start: "Scaffolding project...",
		end: "Project scaffolded",
		while: () =>
			scaffoldProject({
				projectName,
				cwd,
				aocSession: aocSession ?? "",
				aocYear,
				aocUserAgent: aocUserAgent ?? "",
				solutionsDir,
			}),
	});
}

function generateEnvFile(config: {
	AOC_SESSION: string;
	OUTPUT_DIR: string;
	AOC_YEAR: string;
	AOC_USER_AGENT?: string;
}): string {
	const lines: string[] = [];
	for (const [key, value] of Object.entries(config)) {
		if (value !== undefined && value !== "") {
			const needsQuotes = /[\s#=]/.test(value);
			lines.push(`${key}=${needsQuotes ? `"${value}"` : value}`);
		}
	}
	return `${lines.join("\n")}\n`;
}

async function resolveDevDependencies(): Promise<Record<string, string>> {
	const packages = Object.keys(DEV_DEP_FALLBACKS) as Array<
		keyof typeof DEV_DEP_FALLBACKS
	>;

	const resolved = await Promise.all(
		packages.map(async (pkgName) => {
			const version = await getVersion(
				pkgName,
				"latest",
				DEV_DEP_FALLBACKS[pkgName],
			);
			return [pkgName, `^${version}`] as const;
		}),
	);

	return Object.fromEntries(resolved);
}

const PROJECT_SCRIPTS = {
	setup: "rudolph setup",
	"run:input": "rudolph run input",
	"run:sample": "rudolph run sample",
	test: "vitest",
};

function generatePackageJson(
	name: string,
	devDependencies: Record<string, string>,
) {
	return {
		name: toValidName(name),
		private: true,
		type: "module",
		version: "0.1.0",
		scripts: PROJECT_SCRIPTS,
		devDependencies,
		packageManager: `bun@${Bun.version}`,
	};
}

type PackageJson = Record<string, unknown> & {
	scripts?: Record<string, string>;
	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
};

/**
 * Adds the scripts and dev dependencies the Project needs to an existing
 * package.json. Values the user already has, including a dependency listed
 * under `dependencies`, are kept as they are.
 */
function mergePackageJson(
	existing: PackageJson,
	devDependencies: Record<string, string>,
): PackageJson {
	const installed = {
		...existing.dependencies,
		...existing.devDependencies,
	};
	const missingDevDependencies = Object.fromEntries(
		Object.entries(devDependencies).filter(([name]) => !(name in installed)),
	);
	return {
		...existing,
		scripts: { ...PROJECT_SCRIPTS, ...existing.scripts },
		devDependencies: { ...existing.devDependencies, ...missingDevDependencies },
	};
}

async function writePackageJson(
	filePath: string,
	projectName: string,
	devDependencies: Record<string, string>,
) {
	const pkg = fs.existsSync(filePath)
		? mergePackageJson(
				JSON.parse(await fs.promises.readFile(filePath, "utf-8")),
				devDependencies,
			)
		: generatePackageJson(projectName, devDependencies);
	await fs.promises.writeFile(filePath, `${JSON.stringify(pkg, null, 2)}\n`);
}

function generateReadme(projectName: string, year: string) {
	return `# ${projectName}

My solutions for Advent of Code ${year}.

## Setup

\`bun install\`

## Usage

- \`bun run setup\` to prepare a day (defaults to today)
- \`bun run run:sample\` to run solutions on the sample input
- \`bun run run:input\` to run solutions on the real input
- \`bun run test\` to test solutions with vitest
`;
}

/** The Project's source directory, which the `@/` alias points at. */
const SOURCE_DIR = "src";

/** Where the starter helpers go, inside the source directory. */
const HELPERS_DIR = path.join(SOURCE_DIR, "utils");

function generateTsconfig() {
	const tsconfig = {
		compilerOptions: {
			lib: ["ESNext"],
			target: "ESNext",
			module: "Preserve",
			moduleDetection: "force",
			moduleResolution: "bundler",
			allowImportingTsExtensions: true,
			verbatimModuleSyntax: true,
			noEmit: true,
			strict: true,
			skipLibCheck: true,
			types: ["bun"],
			paths: {
				"@/*": [`./${SOURCE_DIR}/*`],
			},
		},
		exclude: ["node_modules", "dist"],
	};
	return `${JSON.stringify(tsconfig, null, 2)}\n`;
}

function generateVitestConfig() {
	return `import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
	resolve: {
		alias: {
			"@": fileURLToPath(new URL("./${SOURCE_DIR}", import.meta.url)),
		},
	},
});
`;
}

async function writeIfAbsent(filePath: string, content: string) {
	if (fs.existsSync(filePath)) return;
	await fs.promises.writeFile(filePath, content);
}

async function ensureGitignore(cwd: string, entries: string[]): Promise<void> {
	const gitignorePath = path.join(cwd, ".gitignore");
	let content = "";
	if (fs.existsSync(gitignorePath)) {
		content = await fs.promises.readFile(gitignorePath, "utf-8");
	}
	const lines = content.split("\n").filter(Boolean);
	const toAdd = entries.filter((entry) => !lines.includes(entry));
	if (toAdd.length > 0) {
		const combined = `${content.trimEnd()}\n${toAdd.join("\n")}\n`;
		await fs.promises.writeFile(gitignorePath, combined);
	}
}

type ScaffoldContext = {
	projectName: string;
	cwd: string;
	aocSession: string;
	aocYear: string;
	aocUserAgent: string;
	solutionsDir: string;
	/** Copy the starter helpers into `src/utils`. */
	helpers?: boolean;
};

/**
 * The starter helpers ship as templates in the Package's `templates/`
 * directory. Walk up from this module so the lookup works both from source and
 * from the bundled CLI in `dist/`.
 */
function findHelperTemplatesDir(): string {
	let dir = import.meta.dirname;
	while (true) {
		const candidate = path.join(dir, "templates", "starter-helpers");
		if (fs.existsSync(candidate)) return candidate;
		const parent = path.dirname(dir);
		if (parent === dir) {
			throw new Error("Could not find the starter helper templates");
		}
		dir = parent;
	}
}

async function copyHelpers(projectDir: string) {
	const source = findHelperTemplatesDir();
	const target = path.join(projectDir, HELPERS_DIR);
	await fs.promises.mkdir(target, { recursive: true });
	for (const file of await fs.promises.readdir(source)) {
		const content = await fs.promises.readFile(
			path.join(source, file),
			"utf-8",
		);
		await writeIfAbsent(path.join(target, file), content);
	}
}

export async function scaffoldProject(ctx: ScaffoldContext) {
	const projectDir = ctx.cwd;

	const devDependencies = await resolveDevDependencies();

	const envFile = generateEnvFile({
		AOC_SESSION: ctx.aocSession,
		OUTPUT_DIR: `./${ctx.solutionsDir ?? "solutions"}`,
		AOC_YEAR: ctx.aocYear,
		AOC_USER_AGENT: ctx.aocUserAgent,
	});

	const readme = generateReadme(ctx.projectName, ctx.aocYear);

	await fs.promises.mkdir(path.join(projectDir, ctx.solutionsDir), {
		recursive: true,
	});

	// An existing directory's files are never overwritten: package.json gets
	// what the Project needs merged in, everything else is written only if absent.
	await writePackageJson(
		path.resolve(projectDir, "package.json"),
		ctx.projectName,
		devDependencies,
	);
	await writeIfAbsent(path.resolve(projectDir, ".env"), envFile);
	await writeIfAbsent(path.resolve(projectDir, "README.md"), readme);
	await writeIfAbsent(
		path.resolve(projectDir, "tsconfig.json"),
		generateTsconfig(),
	);
	await writeIfAbsent(
		path.resolve(projectDir, "vitest.config.ts"),
		generateVitestConfig(),
	);

	if (ctx.helpers) {
		await copyHelpers(projectDir);
	}

	await ensureGitignore(projectDir, [
		"node_modules",
		"dist",
		"build",
		"coverage",
		"logs",
		"*.log",
		"*.log.*",
		"*.log.*.*",
	]);
}

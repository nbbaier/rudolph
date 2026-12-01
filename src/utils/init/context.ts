export interface Task {
	pending?: string;
	start?: string;
	end?: string;
	while?: () => Promise<unknown>;
	onError?: (error: unknown) => void;
}

export interface InitContext {
	cwd: string;
	dryRun?: boolean;
	yes?: boolean;
	quickMode?: boolean;
	projectName?: string;
	install?: boolean;
	git?: boolean;
	starterHelpers?: boolean;
	solutionsDirArg?: string;
	solutionsDir?: string;
	solutionsPath?: string;
	aocSession?: string;
	aocUserAgent?: string;
	aocYear?: string;
	tasks: Task[];
	exit(code: number): never;
}

export function createContext(options: {
	yes?: boolean;
	dryRun?: boolean;
	install?: boolean;
	git?: boolean;
	helpers?: boolean;
	solutionsDir?: string;
}): InitContext {
	return {
		cwd: process.cwd(),
		dryRun: options.dryRun,
		yes: options.yes,
		install: options.install,
		git: options.git,
		starterHelpers: options.helpers,
		solutionsDirArg: options.solutionsDir,
		tasks: [],
		exit(code: number): never {
			process.exit(code);
		},
	};
}

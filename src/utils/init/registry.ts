const DEFAULT_REGISTRY = "https://registry.npmjs.org";

function getRegistry(): string {
	const configured = process.env.npm_config_registry?.trim().replace(/\/$/, "");
	if (!configured) return DEFAULT_REGISTRY;
	try {
		return new URL(configured).host ? configured : DEFAULT_REGISTRY;
	} catch {
		return DEFAULT_REGISTRY;
	}
}

export const getVersion = async (
	packageName: string,
	packageTag = "latest",
	fallback = "",
): Promise<string> => {
	try {
		const response = await fetch(
			`${getRegistry()}/${packageName}/${packageTag}`,
			{ redirect: "follow" },
		);
		const data = (await response.json()) as { version?: string };
		return data.version ?? fallback;
	} catch {
		return fallback;
	}
};

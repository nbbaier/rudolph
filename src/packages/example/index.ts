import { normalize } from "./lib/impl";

/**
 * Greets someone by name. The entry point is the package's whole interface;
 * how the name is cleaned up stays hidden in `lib/`.
 */
export function greet(name: string): string {
	return `Hello, ${normalize(name)}!`;
}

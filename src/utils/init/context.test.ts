import { describe, expect, test } from "bun:test";
import { createContext } from "./context";

describe("createContext", () => {
	test("creates context with defaults", () => {
		const ctx = createContext({});
		expect(ctx.cwd).toBe(process.cwd());
		expect(ctx.tasks).toEqual([]);
	});

	test("respects yes option", () => {
		const ctx = createContext({ yes: true });
		expect(ctx.yes).toBe(true);
	});

	test("respects dryRun option", () => {
		const ctx = createContext({ dryRun: true });
		expect(ctx.dryRun).toBe(true);
	});

	test("respects install option", () => {
		const ctx = createContext({ install: false });
		expect(ctx.install).toBe(false);
	});

	test("respects git option", () => {
		const ctx = createContext({ git: true });
		expect(ctx.git).toBe(true);
	});

	test("exit function is defined", () => {
		const ctx = createContext({});
		expect(typeof ctx.exit).toBe("function");
	});
});

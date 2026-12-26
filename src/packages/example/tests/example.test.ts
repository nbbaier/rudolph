import { describe, expect, test } from "bun:test";
import { greet } from "../index";

describe("greet", () => {
	test("greets by name, tidying whitespace", () => {
		expect(greet("  Ada   Lovelace ")).toBe("Hello, Ada Lovelace!");
	});

	test("falls back when the name is blank", () => {
		expect(greet("   ")).toBe("Hello, stranger!");
	});
});

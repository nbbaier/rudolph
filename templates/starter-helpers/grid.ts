import { getNeighbors } from "./neighbors";
import type { Point } from "./point";

/** A rectangular grid of cells, addressed by `Point`. */
export class Grid<T = string> {
	readonly rows: number;
	readonly cols: number;
	private cells: T[][];

	constructor(cells: T[][]) {
		this.cells = cells;
		this.rows = cells.length;
		this.cols = cells[0]?.length ?? 0;
	}

	/**
	 * Builds a grid of single characters from the puzzle input, ignoring
	 * trailing newlines and accepting `\n` or `\r\n` line endings (the same rows
	 * as `charGrid` from `@nbbaier/rudolph`).
	 */
	static fromInput(input: string): Grid<string> {
		const body = input.replace(/(?:\r?\n)+$/, "");
		const rows = body === "" ? [] : body.split(/\r?\n/);
		return new Grid(rows.map((line) => [...line]));
	}

	inBounds({ x, y }: Point): boolean {
		return x >= 0 && x < this.cols && y >= 0 && y < this.rows;
	}

	get(point: Point): T | undefined {
		return this.inBounds(point) ? this.cells[point.y]?.[point.x] : undefined;
	}

	set(point: Point, value: T): void {
		const row = this.cells[point.y];
		if (row && this.inBounds(point)) row[point.x] = value;
	}

	/** The in-bounds neighbors of `point`. */
	getNeighbors(point: Point, diagonal = false): Point[] {
		return getNeighbors(point, diagonal).filter((p) => this.inBounds(p));
	}

	/** Every point in the grid with its value, row by row. */
	*entries(): Generator<[Point, T]> {
		for (let y = 0; y < this.rows; y++) {
			for (let x = 0; x < this.cols; x++) {
				yield [{ x, y }, this.cells[y]?.[x] as T];
			}
		}
	}

	/** The first point whose value is `value`, if any. */
	find(value: T): Point | undefined {
		for (const [point, cell] of this.entries()) {
			if (cell === value) return point;
		}
		return undefined;
	}

	clone(): Grid<T> {
		return new Grid(this.cells.map((row) => [...row]));
	}

	toString(): string {
		return this.cells.map((row) => row.join("")).join("\n");
	}
}

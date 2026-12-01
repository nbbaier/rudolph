/** A position on a grid: `x` is the column, `y` is the row (down is positive). */
export interface Point {
	x: number;
	y: number;
}

/** A single step across the grid. */
export interface Direction {
	dx: number;
	dy: number;
}

export type Cardinal = "u" | "r" | "d" | "l";
export type Diagonal = "ur" | "dr" | "dl" | "ul";

export const CARDINALS: Record<Cardinal, Direction> = {
	u: { dx: 0, dy: -1 },
	r: { dx: 1, dy: 0 },
	d: { dx: 0, dy: 1 },
	l: { dx: -1, dy: 0 },
};

export const DIAGONALS: Record<Diagonal, Direction> = {
	ur: { dx: 1, dy: -1 },
	dr: { dx: 1, dy: 1 },
	dl: { dx: -1, dy: 1 },
	ul: { dx: -1, dy: -1 },
};

export function move(point: Point, direction: Direction, steps = 1): Point {
	return {
		x: point.x + direction.dx * steps,
		y: point.y + direction.dy * steps,
	};
}

/** A string key for a point, for use in a `Set` or as a `Map` key. */
export function pointKey(point: Point): string {
	return `${point.x},${point.y}`;
}

export function parsePointKey(key: string): Point {
	const [x, y] = key.split(",").map(Number);
	return { x: x ?? 0, y: y ?? 0 };
}

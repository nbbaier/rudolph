import { CARDINALS, DIAGONALS, move, type Point } from "./point";

/**
 * The points next to `point`: the four cardinal neighbours, or all eight when
 * `diagonal` is true. Bounds are not checked.
 */
export function getNeighbors(point: Point, diagonal = false): Point[] {
	const directions = diagonal
		? [...Object.values(CARDINALS), ...Object.values(DIAGONALS)]
		: Object.values(CARDINALS);
	return directions.map((direction) => move(point, direction));
}

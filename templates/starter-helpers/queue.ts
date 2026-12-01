/** A first-in, first-out queue with constant-time `enqueue` and `dequeue`. */
export class Queue<T> {
	private items: T[] = [];
	private head = 0;

	constructor(initial: Iterable<T> = []) {
		for (const item of initial) this.enqueue(item);
	}

	enqueue(item: T): void {
		this.items.push(item);
	}

	dequeue(): T | undefined {
		if (this.head >= this.items.length) return undefined;
		const item = this.items[this.head];
		this.head++;
		// Drop consumed items once they make up most of the backing array.
		if (this.head > 1024 && this.head * 2 > this.items.length) {
			this.items = this.items.slice(this.head);
			this.head = 0;
		}
		return item;
	}

	peek(): T | undefined {
		return this.items[this.head];
	}

	get size(): number {
		return this.items.length - this.head;
	}

	isEmpty(): boolean {
		return this.size === 0;
	}
}

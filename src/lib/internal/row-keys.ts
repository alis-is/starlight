// Reuse DOM nodes across array replacements, even for repeated primitive values
// or multiple occurrences of the same File. Only retain the latest collection.
export class RowKeys {
	private nextId = 0;
	private ids = new Map<unknown, number[]>();

	rows<T>(items: ArrayLike<T>, key: (item: T) => unknown = (item) => item) {
		const next = new Map<unknown, number[]>();
		const rows = Array.from(items, (it, i) => {
			const identity = key(it);
			const ids = next.get(identity) ?? [];
			const uid = this.ids.get(identity)?.[ids.length] ?? this.nextId++;
			ids.push(uid);
			next.set(identity, ids);
			return { it, i, uid };
		});
		this.ids = next;
		return rows;
	}

	// When equal values exist, retire the specific occurrence the user removed.
	remove(identity: unknown, uid: number) {
		const ids = this.ids.get(identity);
		if (!ids || ids.length < 2) return;
		const index = ids.indexOf(uid);
		if (index !== -1) ids.splice(index, 1);
	}
}

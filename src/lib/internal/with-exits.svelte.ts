import { retire } from './motion.ts';

// Keep departing keyed rows in their original slots until CSS finishes. A
// returning key reuses its DOM node and cancels the pending removal.
export function withExits<T>(
	read: () => T[],
	key: (row: T) => unknown,
	enabled: (previousCount: number) => boolean = () => true,
	single?: () => unknown
) {
	let previous: T[] | undefined;
	/* eslint-disable svelte/prefer-svelte-reactivity -- These are immutable membership snapshots once the derived value is published. */
	let view = $derived.by(() => {
		const rows = read();
		const all = enabled(previous?.length ?? 0);
		const one = all ? undefined : single?.();
		let rendered = rows;
		let leaving: Set<unknown> | undefined;
		let entering: Set<unknown> | undefined;
		if (previous && all) {
			const live = new Set(rows.map(key));
			const added = new Set(live);
			entering = added;
			previous.forEach((row, i) => {
				const id = key(row);
				added.delete(id);
				if (live.has(id)) return;
				if (rendered === rows) rendered = rows.slice();
				rendered.splice(i, 0, row);
				(leaving ??= new Set()).add(id);
			});
		} else if (previous && one !== undefined) {
			// A single explicit removal should not index a whole large collection.
			const i = previous.findIndex((row) => key(row) === one);
			if (i >= 0 && !rows.some((row) => key(row) === one)) {
				rendered = rows.slice();
				rendered.splice(i, 0, previous[i]);
				leaving = new Set([one]);
			}
		}
		previous = rendered;
		return { rows: rendered, leaving, entering };
	});

	/* eslint-enable svelte/prefer-svelte-reactivity */
	const leaving = $derived(view.leaving);
	const entering = $derived(view.entering);

	return {
		get rows() {
			return view.rows;
		},
		entering(id: unknown) {
			return entering?.has(id);
		},
		exiting(id: unknown) {
			return leaving?.has(id);
		},
		exit(id: unknown) {
			if (!leaving?.has(id)) return;
			return (node: HTMLElement) => {
				let active = true;
				retire(node, () => {
					if (!active || !leaving?.has(id)) return;
					previous = view.rows.filter((row) => key(row) !== id);
					view = { ...view, rows: previous };
				});
				return () => {
					active = false;
				};
			};
		}
	};
}

// One subscription per row. Only changing rows need a class or a cleanup.
export function rowMotion(rows: ReturnType<typeof withExits>, id: unknown) {
	const exit = rows.exit(id);
	if (!exit && !rows.entering(id)) return;
	return (node: HTMLElement) => {
		const name = exit ? 'sl-row-exit' : 'sl-row-enter';
		node.inert = !!exit;
		node.classList.add(name);
		const cleanup = exit?.(node);
		return () => {
			cleanup?.();
			node.inert = false;
			node.classList.remove(name);
		};
	};
}

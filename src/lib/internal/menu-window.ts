import type { MenuEntry, MenuGroup } from './menu-items.ts';

type Row = { group: MenuGroup; entry?: MenuEntry; position?: number };

export function layoutMenuGroups(groups: MenuGroup[]) {
	const rows: Row[] = [];
	const optionRows: number[] = [];
	for (const group of groups) {
		if (group.label) rows.push({ group });
		for (const entry of group.entries) {
			optionRows.push(rows.length);
			rows.push({ group, entry, position: optionRows.length });
		}
	}
	return { rows, optionRows };
}

export function windowMenuGroups(
	rows: Row[],
	rowHeight: number,
	scrollTop: number,
	clientHeight: number,
	activeRow: number | undefined
) {
	const overscan = 4;
	const start = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
	const end = Math.min(rows.length, Math.ceil((scrollTop + clientHeight) / rowHeight) + overscan);
	const groups: MenuGroup[] = [];
	let previous: MenuGroup | undefined;
	function add(index: number) {
		const { group, entry, position } = rows[index];
		if (!previous || previous.key !== group.key) {
			previous = { key: group.key, label: group.label, entries: [] };
			groups.push(previous);
		}
		if (entry) previous.entries.push({ ...entry, row: index, position });
		else previous.header = index;
	}
	// Keep the active descendant mounted during independent pointer scrolling.
	if (activeRow !== undefined && activeRow < start) add(activeRow);
	for (let row = start; row < end; row++) add(row);
	if (activeRow !== undefined && activeRow >= end) add(activeRow);
	return groups;
}

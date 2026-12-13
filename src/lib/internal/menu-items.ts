import type { MenuItem } from '../types.ts';

export function sameMenuItem(item: MenuItem, other: MenuItem) {
	return (
		item === other ||
		(item.value == null
			? other.value == null && item.label === other.label
			: Object.is(item.value, other.value))
	);
}

export function indexMenuItems(items: MenuItem[]) {
	const byValue = new Map<unknown, MenuItem[]>();
	for (const item of items) {
		const value = item.value ?? null;
		const matches = byValue.get(value);
		if (matches) matches.push(item);
		else byValue.set(value, [item]);
	}
	return byValue;
}

export function sameMenuSelection(
	item: MenuItem,
	other: MenuItem,
	options: MenuItem[] | undefined,
	matchLabel: boolean
) {
	if (item === other) return true;
	if (!sameMenuItem(item, other)) return false;
	if (!matchLabel && (options?.length ?? 0) < 2) return true;
	if (options?.includes(item) && options.includes(other)) return false;
	return item.label === other.label && item.group === other.group;
}

export type MenuEntry = { item: MenuItem; index: number; row?: number; position?: number };
export type MenuGroup = { label?: string; entries: MenuEntry[]; key: number; header?: number };

export function groupMenuItems(items: MenuItem[], searchTerm: string): MenuGroup[] {
	const byLabel = new Map<string | undefined, MenuEntry[]>();
	for (const [index, item] of items.entries()) {
		if (item.hidden) continue;
		const label = item.group || undefined;
		let entries = byLabel.get(label);
		if (!entries) {
			entries = [];
			byLabel.set(label, entries);
		}
		if (!searchTerm || item.label.toLowerCase().includes(searchTerm)) entries.push({ item, index });
	}
	const groups = [];
	for (const [label, entries] of byLabel) {
		if (!entries.length) continue;
		groups.push({ label, entries, key: entries[0].index });
	}
	return groups;
}

// Only menus with a recent-search history need to reconcile it with live results.
export function recentGroup(recentItems: MenuItem[] = []) {
	if (!recentItems.length) return;
	return (groups: MenuGroup[], sourceByValue: Map<unknown, MenuItem[]>, label: string) => {
		const entries = recentItems
			.map((recent, index) => {
				const matches = sourceByValue.get(recent.value ?? null);
				const item = matches?.find((item) => sameMenuSelection(item, recent, matches, true));
				return { item: item ?? recent, index: -index - 1 };
			})
			.filter(({ item }) => !item.hidden);
		if (entries.length) {
			const shown = new Set(entries.map(({ item }) => item));
			groups.forEach((group) => {
				group.entries = group.entries.filter(({ item }) => !shown.has(item));
			});
			return [{ label, entries, key: -1 }, ...groups.filter((group) => group.entries.length)];
		}
		return groups;
	};
}

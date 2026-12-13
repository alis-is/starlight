export type GridPreferences = {
	order: string[];
	hidden: string[];
	widths: Record<string, number | undefined>;
};

const prefix = 'starlight:data-grid:';

export function readGridPreferences(key?: string): GridPreferences {
	try {
		const raw = key && window.localStorage.getItem(prefix + key);
		if (raw) {
			const saved = JSON.parse(raw);
			if (saved?.version === 1) {
				const keys = (value: unknown) =>
					Array.isArray(value) ? value.filter((key): key is string => typeof key === 'string') : [];
				const widths: GridPreferences['widths'] = {};
				// Only prefixed column keys can be widths. Array indices never qualify.
				for (const [key, width] of Object.entries(saved.widths ?? {})) {
					if (
						key.startsWith(':') &&
						typeof width === 'number' &&
						Number.isFinite(width) &&
						width > 0
					)
						widths[key] = width;
				}
				return {
					order: keys(saved.order),
					hidden: keys(saved.hidden),
					widths
				};
			}
		}
	} catch {
		// Storage may be blocked or contain older or malformed preferences.
	}
	return { order: [], hidden: [], widths: {} };
}

export function writeGridPreferences(key: string, preferences: GridPreferences) {
	try {
		window.localStorage.setItem(prefix + key, JSON.stringify({ version: 1, ...preferences }));
	} catch {
		// Preferences still apply to the current grid when storage is unavailable or full.
	}
}

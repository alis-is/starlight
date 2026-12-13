// Callers use plain option objects. Bound retention even when locales or time zones
// come from user input in a long-lived server process.
function cachedFormatter<Options, Formatter>(
	Constructor: new (locale?: string, options?: Options) => Formatter
) {
	const entries = new Map<string, Formatter>();
	return (locale?: string, options?: Options) => {
		const key = JSON.stringify([locale, options]);
		const cached = entries.get(key);
		if (cached) return cached;
		const formatter = new Constructor(locale, options);
		if (entries.size >= 64) entries.delete(entries.keys().next().value!);
		entries.set(key, formatter);
		return formatter;
	};
}

export const numberFormat = /* @__PURE__ */ cachedFormatter<
	Intl.NumberFormatOptions,
	Intl.NumberFormat
>(Intl.NumberFormat);
export const dateTimeFormat = /* @__PURE__ */ cachedFormatter<
	Intl.DateTimeFormatOptions,
	Intl.DateTimeFormat
>(Intl.DateTimeFormat);

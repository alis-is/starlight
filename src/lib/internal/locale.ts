import { getContext, setContext } from 'svelte';

export type Messages = Readonly<Record<string, string>>;
export type LocaleOptions = { locale?: string; messages?: Messages };
type Params = Record<string, string | number>;

const key = Symbol('Starlight locale');

function interpolate(text: string, values?: Params) {
	return values
		? text.replace(/\{(\w+)\}/g, (original, name) => String(values[name] ?? original))
		: text;
}

const defaults = { locale: 'en-US', text: interpolate };

/** Read the nearest provider during component initialization. Safe for SSR. */
export function getLocale() {
	return getContext<typeof defaults | undefined>(key) ?? defaults;
}

/** Pass a getter to keep translations reactive without a global singleton. */
export function setLocale(options: () => LocaleOptions) {
	const parent = getLocale();
	return setContext(key, {
		get locale() {
			return options().locale || parent.locale;
		},
		text(message: string, values?: Params) {
			const dictionary = options().messages;
			return dictionary && Object.hasOwn(dictionary, message)
				? interpolate(dictionary[message], values)
				: parent.text(message, values);
		}
	});
}

/** Extract digits in one formatting call and skip substitution for Latin numerals. */
export function digitParser(format: Intl.NumberFormat) {
	const alphabet = format.format(9876543210);
	if (alphabet === '9876543210') return (text: string) => text;
	const digits = Array.from(alphabet).reverse();
	return (text: string) =>
		text.replace(/\p{Nd}/gu, (digit) => {
			const index = digits.indexOf(digit);
			return index < 0 ? digit : String(index);
		});
}

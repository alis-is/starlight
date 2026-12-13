import { numberFormat } from './intl.ts';
import { digitParser } from './locale.ts';

const segmentSpacing = /[\s\u061c\u200e\u200f\u2066-\u2069]/g;

export function numberEditor(locale: string | undefined, precision?: number, currency?: string) {
	const digits =
		typeof precision === 'number' && Number.isFinite(precision)
			? Math.min(20, Math.max(0, Math.trunc(precision)))
			: undefined;
	const fraction =
		digits === undefined
			? currency
				? {}
				: { maximumFractionDigits: 20 }
			: { minimumFractionDigits: digits, maximumFractionDigits: digits };
	const formatter = numberFormat(locale, {
		...fraction,
		...(currency && { style: 'currency', currency })
	});
	const limit =
		digits ?? (currency ? formatter.resolvedOptions().maximumFractionDigits : undefined);
	const rounding =
		limit === undefined
			? undefined
			: numberFormat('en-US', { useGrouping: false, maximumFractionDigits: limit });
	const editor = numberFormat(locale, { useGrouping: false, maximumFractionDigits: 20 });
	const parts = numberFormat(locale).formatToParts(-12345.6);
	const decimal = parts.find((part) => part.type === 'decimal')?.value.normalize('NFKC') ?? '.';
	const group = parts.find((part) => part.type === 'group')?.value.normalize('NFKC');
	const minus = parts.find((part) => part.type === 'minusSign')?.value.normalize('NFKC') ?? '-';
	const symbol = formatter
		.formatToParts(0)
		.find((part) => part.type === 'currency')
		?.value.normalize('NFKC');
	const parseDigits = digitParser(editor);

	function normalize(value: number | null): number | null {
		if (value === null || !Number.isFinite(value)) return null;
		return rounding ? Number(rounding.format(value)) : value;
	}

	function parse(value: string) {
		let raw = value.normalize('NFKC').trim();
		if (symbol) raw = raw.replaceAll(symbol, '');
		if (group) raw = raw.replaceAll(group, '');
		raw = raw.replace(segmentSpacing, '').replaceAll(decimal, '.').replaceAll(minus, '-');
		raw = parseDigits(raw);
		return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) ? normalize(Number(raw)) : null;
	}

	return { formatter, editor, parse, normalize };
}

export function decimalPlaces(value: number) {
	const [coefficient, exponent = '0'] = String(value).split('e');
	return Math.max(0, (coefficient.split('.')[1]?.length ?? 0) - Number(exponent));
}

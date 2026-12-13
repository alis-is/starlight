import { digitParser } from './locale.ts';
import { dateTimeFormat, numberFormat } from './intl.ts';
import type { Segment } from './segmented-input.ts';

const isoPattern = /^(\d{4})-(\d{2})-(\d{2})$/;
const dateOptions = {
	calendar: 'gregory',
	timeZone: 'UTC',
	year: 'numeric',
	month: '2-digit',
	day: '2-digit'
} satisfies Intl.DateTimeFormatOptions;
const directionMarks = /[\u061c\u200e\u200f]/g;
const dayMilliseconds = 86_400_000;

export const firstDate = '0001-01-01';
export const lastDate = '9999-12-31';
export type DatePart = 'day' | 'month' | 'year';
export const rangeEndContext = Symbol();
export type PrepareRangeEnd = (
	first: Date,
	last: Date
) => ReturnType<typeof rangeEndAvailability> | undefined;

export function utcDate(year: number, month: number, day: number) {
	const date = new Date(0);
	date.setUTCFullYear(year, month, day);
	return date;
}

export function parseDate(value: string) {
	const match = isoPattern.exec(value);
	if (!match) return;
	const year = Number(match[1]);
	const month = Number(match[2]) - 1;
	const day = Number(match[3]);
	const date = utcDate(year, month, day);
	if (
		year > 0 &&
		date.getUTCFullYear() === year &&
		date.getUTCMonth() === month &&
		date.getUTCDate() === day
	) {
		return date;
	}
}

function pad(value: number, length = 2) {
	return String(value).padStart(length, '0');
}

export function dateValue(date: Date) {
	return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function todayValue() {
	const date = new Date();
	return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const todayListeners = new Set<(value: string) => void>();
let stopWatchingToday: (() => void) | undefined;

export function observeDateChange(
	getDate: () => string,
	untilMidnight: () => number,
	listener: (value: string) => void
) {
	let timer: ReturnType<typeof setTimeout>;
	function refresh() {
		clearTimeout(timer);
		listener(getDate());
		timer = setTimeout(refresh, Math.max(1, untilMidnight()));
	}

	document.addEventListener('visibilitychange', refresh);
	window.addEventListener('focus', refresh);
	refresh();
	return () => {
		clearTimeout(timer);
		document.removeEventListener('visibilitychange', refresh);
		window.removeEventListener('focus', refresh);
	};
}

function untilLocalMidnight() {
	const now = new Date();
	const midnight = new Date(now);
	midnight.setHours(24, 0, 0, 0);
	return midnight.getTime() - now.getTime();
}

export function observeToday(listener: (value: string) => void) {
	todayListeners.add(listener);
	if (todayListeners.size === 1) {
		stopWatchingToday = observeDateChange(todayValue, untilLocalMidnight, (value) => {
			for (const notify of todayListeners) notify(value);
		});
	} else {
		listener(todayValue());
	}
	return () => {
		todayListeners.delete(listener);
		if (todayListeners.size === 0) {
			stopWatchingToday?.();
			stopWatchingToday = undefined;
		}
	};
}

export function addDays(date: Date, amount: number) {
	// Calendar dates are UTC midnights, independent of local clock changes.
	return new Date(date.getTime() + amount * dayMilliseconds);
}

export function addMonths(date: Date, amount: number) {
	const day = date.getUTCDate();
	const target = utcDate(date.getUTCFullYear(), date.getUTCMonth() + amount, day);
	// Overflow into the following month means the requested day did not exist.
	if (target.getUTCDate() !== day) target.setUTCDate(0);
	return target;
}

export function monthLength(date: Date) {
	return utcDate(date.getUTCFullYear(), date.getUTCMonth() + 1, 0).getUTCDate();
}

export function stepDate(value: string, part: DatePart, amount: 1 | -1) {
	const date = parseDate(value);
	if (!date) return;
	const stepped =
		part === 'day'
			? addDays(date, amount)
			: addMonths(date, part === 'month' ? amount : 12 * amount);
	const year = stepped.getUTCFullYear();
	return year < 1 || year > 9999 ? value : dateValue(stepped);
}

export function monthStart(date: Date) {
	return utcDate(date.getUTCFullYear(), date.getUTCMonth(), 1);
}

export function clampDate(value: string, min = firstDate, max = lastDate) {
	return value < min ? min : value > max ? max : value;
}

export function dateAllowed(
	value: string,
	min = firstDate,
	max = lastDate,
	disabledDate?: (value: string) => boolean
) {
	return value >= min && value <= max && !disabledDate?.(value);
}

export interface RangeConstraints {
	minDays?: number;
	maxDays?: number;
	disabledDate?: (value: string) => boolean;
	excludeDisabledDates?: boolean;
}

function firstUnavailable(
	start: number,
	end: number,
	disabledDate: (value: string) => boolean,
	direction = 1
) {
	const step = direction * dayMilliseconds;
	const limit = direction * end;
	for (let day = start + step; direction * day <= limit; day += step) {
		if (disabledDate(dateValue(new Date(day)))) return day;
	}
}

export function dateRangeIssue(
	start: string,
	end: string,
	{ minDays, maxDays, disabledDate, excludeDisabledDates }: RangeConstraints
) {
	if (start > end) return 'order';
	const first = parseDate(start);
	const last = parseDate(end);
	if (!first || !last) return;
	const firstDay = first.getTime();
	const lastDay = last.getTime();
	const length = (lastDay - firstDay) / dayMilliseconds + 1;
	if (minDays !== undefined && length < minDays) return 'short';
	if (maxDays !== undefined && length > maxDays) return 'long';
	if (
		excludeDisabledDates &&
		disabledDate &&
		firstUnavailable(firstDay, lastDay - dayMilliseconds, disabledDate) !== undefined
	)
		return 'unavailable';
}

export function rangeEndAvailability(
	anchor: Date,
	firstVisible: Date,
	lastVisible: Date,
	{ minDays, maxDays, disabledDate, excludeDisabledDates }: RangeConstraints
) {
	const start = anchor.getTime();
	const reach =
		maxDays === undefined || Number.isNaN(maxDays)
			? Infinity
			: (Math.floor(maxDays) - 1) * dayMilliseconds;
	let earliest = start - reach;
	let latest = start + reach;

	if (excludeDisabledDates && disabledDate) {
		const first = Math.max(firstVisible.getTime(), earliest);
		const last = Math.min(lastVisible.getTime(), latest);
		// Every possible end in a direction shares the same path from the anchor.
		// Stop at the first blocker or at the farthest visible candidate.
		if (first <= last) {
			const before = firstUnavailable(start, first, disabledDate, -1);
			const after = firstUnavailable(start, last, disabledDate);
			if (before !== undefined) earliest = before + dayMilliseconds;
			if (after !== undefined) latest = after - dayMilliseconds;
		}
	}

	return (end: Date, key: string) => {
		const day = end.getTime();
		const length = Math.abs(day - start) / dayMilliseconds + 1;
		return (
			day >= earliest &&
			day <= latest &&
			!(minDays !== undefined && length < minDays) &&
			(excludeDisabledDates || !disabledDate?.(key))
		);
	};
}

// One formatter and parse pattern per field, rebuilt only when the locale changes.
export function dateFormatter(locale: string) {
	const formatter = dateTimeFormat(locale, dateOptions);
	const parseDigits = digitParser(numberFormat(locale, { useGrouping: false }));
	const parts = formatter.formatToParts(utcDate(2000, 0, 1));
	const partOrder = parts
		.map(({ type }) => type)
		.filter((type): type is DatePart => type === 'day' || type === 'month' || type === 'year');
	const isoOrder: DatePart[] = ['year', 'month', 'day'];
	const placeholder = parts
		.map(({ type, value }) =>
			type === 'year'
				? 'YYYY'
				: type === 'month'
					? 'MM'
					: type === 'day'
						? 'DD'
						: value.replace(directionMarks, '')
		)
		.join('');
	const pattern = parts
		.map(({ type, value }) => {
			if (type === 'year') return '(?<year>\\d{1,4})';
			if (type === 'month' || type === 'day') return `(?<${type}>\\d{1,2})`;
			return value.replace(directionMarks, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		})
		.join('');
	const localized = new RegExp(`^${pattern}$`);
	function display(value: string) {
		const date = parseDate(value);
		return date ? formatter.format(date).replace(directionMarks, '') : '';
	}
	function parse(text: string) {
		const normalized = parseDigits(text.trim().replace(directionMarks, ''));
		if (isoPattern.test(normalized)) return parseDate(normalized) ? normalized : undefined;
		const match = localized.exec(normalized)?.groups;
		if (!match) return;
		const value = `${pad(Number(match.year), 4)}-${pad(Number(match.month))}-${pad(Number(match.day))}`;
		return parseDate(value) ? value : undefined;
	}

	function segments(text: string): Segment<DatePart>[] {
		const normalized = parseDigits(text.trim().replace(directionMarks, ''));
		const order = isoPattern.test(normalized) ? isoOrder : partOrder;
		if (order === partOrder && !localized.test(normalized)) return [];
		return [...text.matchAll(/\p{Nd}+/gu)].map(({ 0: digits, index }, i) => ({
			part: order[i],
			start: index,
			end: index + digits.length
		}));
	}

	return { display, parse, placeholder, segments };
}

export function firstWeekday(locale: string) {
	const region = new Intl.Locale(locale) as Intl.Locale & {
		getWeekInfo?: () => { firstDay: number };
		weekInfo?: { firstDay: number };
	};
	const weekInfo = region.getWeekInfo?.() ?? region.weekInfo;
	return weekInfo ? weekInfo.firstDay % 7 : region.maximize().region === 'US' ? 0 : 1;
}

import { digitParser } from './locale.ts';
import { dateTimeFormat, numberFormat } from './intl.ts';
import type { Segment } from './segmented-input.ts';

export type TimeFormat = '12' | '24' | 12 | 24;
export type TimeInterval = readonly [number, number];
export type TimePart = 'hour' | 'minute' | 'second' | 'dayPeriod';

export function isTimePart(part: string): part is TimePart {
	return part === 'hour' || part === 'minute' || part === 'second' || part === 'dayPeriod';
}

const dayLength = 24 * 60 * 60;
const dayEnd = dayLength - 1;

export function parseTime(value: string) {
	const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value);
	if (!match) return;
	const [, hours, minutes, seconds = '0'] = match;
	if (+hours > 23 || +minutes > 59 || +seconds > 59) return;
	return +hours * 3600 + +minutes * 60 + +seconds;
}

export function timeValue(value: number, seconds: boolean) {
	const pad = (part: number) => String(part).padStart(2, '0');
	const hours = pad(Math.floor(value / 3600));
	const minutes = pad(Math.floor(value / 60) % 60);
	return `${hours}:${minutes}${seconds ? `:${pad(value % 60)}` : ''}`;
}

export function timeIntervals(min: string, max: string): TimeInterval[] {
	return circularIntervals(parseTime(min) ?? 0, parseTime(max) ?? dayEnd);
}

function circularIntervals(first: number, last: number): TimeInterval[] {
	return first <= last
		? [[first, last]]
		: [
				[0, last],
				[first, dayEnd]
			];
}

export function intersectTimeIntervals(a: TimeInterval[], b: TimeInterval[]) {
	return a.flatMap(([low, high]) =>
		b.flatMap(([first, last]): TimeInterval[] => {
			const start = Math.max(low, first);
			const end = Math.min(high, last);
			return start <= end ? [[start, end]] : [];
		})
	);
}

export function containsTime(intervals: TimeInterval[], value: number) {
	return intervals.some(([first, last]) => value >= first && value <= last);
}

export function normalizeMinuteStep(step: number) {
	return Number.isFinite(step) ? Math.min(60, Math.max(1, Math.floor(step))) : 1;
}

export function onMinuteStep(value: number, minuteStep: number) {
	return (Math.floor(value / 60) % 60) % minuteStep === 0;
}

export function localTime(now = new Date()) {
	return now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
}

function wrapTime(value: number) {
	return ((value % dayLength) + dayLength) % dayLength;
}

export function rangeIntervals(
	intervals: TimeInterval[],
	other: string,
	endpoint: 'start' | 'end',
	min: number | undefined,
	max: number | undefined
) {
	const stamp = parseTime(other);
	if (stamp === undefined || (min === undefined && max === undefined)) return intervals;
	const low = Math.max(0, Math.ceil((min !== undefined && Number.isFinite(min) ? min : 0) * 60));
	const high = Math.min(
		dayEnd,
		Math.floor((max !== undefined && Number.isFinite(max) ? max : 1440) * 60)
	);
	if (low > high) return [];
	const start = endpoint === 'end' ? stamp + low : stamp - high;
	const end = endpoint === 'end' ? stamp + high : stamp - low;
	return intersectTimeIntervals(intervals, circularIntervals(wrapTime(start), wrapTime(end)));
}

// Select the closest available value within the chosen hour, minute, or period.
export function nearestTime(
	intervals: TimeInterval[],
	value: number,
	seconds: boolean,
	minuteStep = 1,
	first = 0,
	last = dayEnd
) {
	const step = seconds ? 1 : 60;
	let nearest: number | undefined;
	function consider(start: number, end: number) {
		if (start > end) return;
		const candidate = Math.max(start, Math.min(end, Math.floor(value / step) * step));
		if (nearest === undefined || Math.abs(value - candidate) < Math.abs(value - nearest)) {
			nearest = candidate;
		}
	}

	for (const [low, high] of intervals) {
		const start = Math.ceil(Math.max(first, low) / step) * step;
		const end = Math.floor(Math.min(last, high) / step) * step;
		if (start > end) continue;
		if (minuteStep === 1) {
			consider(start, end);
			continue;
		}
		const target = Math.min(end, Math.max(start, value));
		const hour = Math.floor(target / 3600) * 3600;
		const minute = Math.floor((target - hour) / 60 / minuteStep) * minuteStep;
		const before = hour + minute * 60;
		const after = hour + Math.min(60, minute + minuteStep) * 60;
		const tail = seconds ? 59 : 0;
		consider(Math.max(start, before), Math.min(end, before + tail));
		consider(Math.max(start, after), Math.min(end, after + tail));
	}
	return nearest;
}

export function stepTime(
	value: string,
	part: TimePart,
	direction: 1 | -1,
	intervals: TimeInterval[],
	seconds: boolean,
	minuteStep: number
) {
	if (!intervals.length) return;
	const current = parseTime(value);
	if (current === undefined) {
		const initial = nearestTime(intervals, 0, seconds, minuteStep);
		return initial === undefined ? undefined : timeValue(initial, seconds);
	}
	const hour = Math.floor(current / 3600) * 3600;
	const minute = Math.floor(current / 60) * 60;
	const increment = { hour: 3600, minute: 60, second: 1, dayPeriod: 43200 }[part];
	const offset = part === 'minute' ? current % 60 : part === 'hour' ? current % 3600 : 0;
	const start = part === 'minute' ? minute : part === 'hour' ? hour : current;
	const attempts = part === 'second' ? 60 : dayLength / increment;
	for (let index = 1; index <= attempts; index += 1) {
		const first =
			part === 'second'
				? minute + (((current % 60) + direction * index + 60) % 60)
				: wrapTime(start + direction * increment * index);
		const last = part === 'hour' || part === 'minute' ? first + increment - 1 : first;
		const next = nearestTime(intervals, first + offset, seconds, minuteStep, first, last);
		if (next !== undefined) return timeValue(next, seconds);
	}
}

function displayDate(value: number) {
	return new Date(Date.UTC(2000, 0, 1, 0, 0, value));
}

function escapePattern(text: string) {
	return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function timeFormatter(locale: string, format: TimeFormat | undefined, seconds: boolean) {
	const hour12 =
		format === undefined
			? dateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hour12
			: String(format) === '12';
	const time = dateTimeFormat(locale, {
		hour: '2-digit',
		minute: '2-digit',
		second: seconds ? '2-digit' : undefined,
		hourCycle: hour12 ? 'h12' : 'h23',
		timeZone: 'UTC'
	});
	const digits = numberFormat(locale, { useGrouping: false });
	const twoDigits = numberFormat(locale, {
		useGrouping: false,
		minimumIntegerDigits: 2
	});
	const parseDigits = digitParser(digits);
	const sample = time.formatToParts(displayDate(13 * 3600));
	const periods = [0, 12 * 3600].map(
		(value, index) =>
			time.formatToParts(displayDate(value)).find((part) => part.type === 'dayPeriod')?.value ??
			(index === 0 ? 'AM' : 'PM')
	);
	const normalize = (text: string) => text.replace(/\p{Cf}/gu, '').toLocaleLowerCase(locale);
	const localizedPeriods = periods.map((label) => normalize(label).trim());
	const periodPattern = hour12
		? new RegExp([...new Set([...periods, 'AM', 'PM'])].map(escapePattern).join('|'), 'iu')
		: undefined;
	const numericOrder = sample
		.map(({ type }) => type)
		.filter((type) => isTimePart(type) && type !== 'dayPeriod');
	const localizedPattern = new RegExp(
		`^${sample
			.map(({ type, value }) => {
				if (type === 'hour') return '(?<hour>\\d{1,2})';
				if (type === 'minute' || type === 'second') return `(?<${type}>\\d{2})`;
				if (type === 'dayPeriod')
					return `(?<period>${localizedPeriods.map(escapePattern).join('|')})`;
				return escapePattern(normalize(value)).replace(/\s+/g, '\\s*');
			})
			.join('')}$`
	);

	function parse(text: string) {
		let normalized = normalize(text).trim();
		if (!normalized) return '';
		normalized = parseDigits(normalized);
		let match = localizedPattern.exec(normalized)?.groups;
		let period = match?.period ? localizedPeriods.indexOf(match.period) : -1;
		if (!match && hour12) {
			for (const [index, label] of [...localizedPeriods, 'am', 'pm'].entries()) {
				if (normalized.startsWith(label)) {
					normalized = normalized.slice(label.length).trim();
				} else if (normalized.endsWith(label)) {
					normalized = normalized.slice(0, -label.length).trim();
				} else continue;
				period = index % 2;
				break;
			}
		}
		match ??= /^(?<hour>\d{1,2})\s*:\s*(?<minute>\d{2})(?:\s*:\s*(?<second>\d{2}))?$/.exec(
			normalized
		)?.groups;
		if (!match) return;
		let hours = Number(match.hour);
		if (period >= 0) {
			if (hours < 1 || hours > 12) return;
			hours = (hours % 12) + period * 12;
		}
		const minute = Number(match.minute);
		const second = Number(match.second ?? 0);
		if (hours < 24 && minute < 60 && second < 60) {
			return timeValue(hours * 3600 + minute * 60 + second, seconds || match.second !== undefined);
		}
	}

	function display(value: string) {
		const parsed = parseTime(value);
		return parsed === undefined ? value : time.format(displayDate(parsed));
	}

	const placeholder = display('00:00');

	function segments(text: string): Segment<TimePart>[] {
		if (parse(text) === undefined) return [];
		const source = text || placeholder;
		const numbers = [...source.matchAll(/\p{Nd}+/gu)];
		const order =
			numbers.length === numericOrder.length
				? numericOrder
				: (['hour', 'minute', 'second'] as const);
		const result: Segment<TimePart>[] = numbers
			.slice(0, order.length)
			.map(({ 0: number, index }, i) => ({
				part: order[i],
				start: index,
				end: index + number.length
			}));
		const period = periodPattern?.exec(source);
		if (period) {
			result.push({ part: 'dayPeriod', start: period.index, end: period.index + period[0].length });
		}
		return result.sort((first, second) => first.start - second.start);
	}

	return {
		hour12,
		periods,
		digits,
		twoDigits,
		parse,
		display,
		segments,
		placeholder
	};
}

export type TimeFormatter = ReturnType<typeof timeFormatter>;

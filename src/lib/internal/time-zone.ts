import { dateValue, parseDate } from './date-values.ts';
import { dateTimeFormat } from './intl.ts';
import type { TimeInterval } from './time-values.ts';

export type TimeDisambiguation = 'earlier' | 'later' | 'reject';

const dayLength = 86400;
const transitionProbe = 6 * 3600;

interface WallRange {
	start: number;
	end: number;
	offset: number;
}

export function timeZoneClock(timeZone: string) {
	let formatter: Intl.DateTimeFormat;
	try {
		formatter = dateTimeFormat('en-GB-u-nu-latn', { timeZone, timeZoneName: 'longOffset' });
	} catch (error) {
		if (error instanceof RangeError) return;
		throw error;
	}

	const days = new Map<string, { midnight: number; ranges: WallRange[] }>();

	function offsetAt(instant: number) {
		const name = formatter
			.formatToParts(instant * 1000)
			.find((part) => part.type === 'timeZoneName');
		const offset = /^GMT([+-])(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(name?.value ?? '');
		if (!offset) return 0;
		const [, sign, hour, minute, second = '0'] = offset;
		return (sign === '-' ? -1 : 1) * (Number(hour) * 3600 + Number(minute) * 60 + Number(second));
	}

	function local(instant = new Date()) {
		const utc = Math.floor(instant.getTime() / 1000);
		const wall = utc + offsetAt(utc);
		return {
			date: dateValue(new Date(wall * 1000)),
			stamp: ((wall % dayLength) + dayLength) % dayLength
		};
	}

	function dayRanges(day: string) {
		const cached = days.get(day);
		if (cached) return cached;
		const date = parseDate(day);
		if (!date) return;
		const midnight = date.getTime() / 1000;
		const ranges: WallRange[] = [];

		function addRange(first: number, last: number, offset: number) {
			const start = Math.max(0, first + offset - midnight);
			const end = Math.min(dayLength - 1, last + offset - midnight);
			if (start <= end) ranges.push({ start, end, offset });
		}

		// Project each UTC offset span onto this wall-clock date. A clock change
		// leaves a gap or creates two intersecting spans.
		let first = midnight - dayLength;
		let offset = offsetAt(first);
		const limit = midnight + 2 * dayLength;
		for (let probe = first + transitionProbe; probe <= limit; probe += transitionProbe) {
			const nextOffset = offsetAt(probe);
			if (offset === nextOffset) continue;
			let lower = probe - transitionProbe;
			let upper = probe;
			while (upper - lower > 1) {
				const middle = Math.floor((lower + upper) / 2);
				if (offsetAt(middle) === offset) lower = middle;
				else upper = middle;
			}
			addRange(first, upper - 1, offset);
			first = upper;
			offset = nextOffset;
		}
		addRange(first, limit, offset);

		if (days.size >= 72) {
			const oldest = days.keys().next().value;
			if (oldest !== undefined) days.delete(oldest);
		}
		const result = { midnight, ranges };
		days.set(day, result);
		return result;
	}

	function intervals(day: string, rejectOverlap: boolean): TimeInterval[] {
		const ranges = dayRanges(day)?.ranges ?? [];
		const edges = [...new Set(ranges.flatMap(({ start, end }) => [start, end + 1]))].sort(
			(a, b) => a - b
		);
		return edges.slice(0, -1).flatMap((start, index): TimeInterval[] => {
			const matches = ranges.filter((range) => range.start <= start && range.end >= start).length;
			return matches && (!rejectOverlap || matches === 1) ? [[start, edges[index + 1] - 1]] : [];
		});
	}

	function candidates(day: string, stamp: number) {
		const data = dayRanges(day);
		if (!data) return [];
		return data.ranges
			.filter(({ start, end }) => stamp >= start && stamp <= end)
			.map(({ offset }) => data.midnight + stamp - offset)
			.sort((a, b) => a - b);
	}

	function instant(day: string, stamp: number, disambiguation: TimeDisambiguation) {
		const matches = candidates(day, stamp);
		if (!matches.length || (matches.length > 1 && disambiguation === 'reject')) return '';
		const seconds = disambiguation === 'later' ? matches.at(-1)! : matches[0];
		return new Date(seconds * 1000).toISOString();
	}

	function untilNextDay(now = new Date()) {
		const data = dayRanges(local(now).date);
		if (!data) return dayLength * 1000;
		let last = Math.floor(now.getTime() / 1000);
		for (const { start, end, offset } of data.ranges) {
			const first = data.midnight + start - offset;
			const final = data.midnight + end - offset;
			if (last + 1 >= first && last <= final) last = final;
		}
		return (last + 1) * 1000 - now.getTime();
	}

	return { local, intervals, candidates, instant, untilNextDay };
}

export type TimeZoneClock = NonNullable<ReturnType<typeof timeZoneClock>>;

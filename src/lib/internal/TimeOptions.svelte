<script lang="ts">
	import TimeColumn from './TimeColumn.svelte';
	import { getLocale } from './locale.ts';
	import {
		containsTime,
		nearestTime,
		onMinuteStep,
		parseTime,
		timeValue,
		type TimeFormatter,
		type TimeInterval
	} from './time-values.ts';

	interface Props {
		value: string;
		intervals: TimeInterval[];
		formatter: TimeFormatter;
		seconds: boolean;
		minuteStep: number;
		choose: (value: string) => void;
		autofocus?: boolean;
	}

	const i18n = getLocale();
	let {
		value,
		intervals,
		formatter,
		seconds,
		minuteStep,
		choose,
		autofocus = false
	}: Props = $props();
	const parsed = $derived(parseTime(value));
	const fallback = $derived(nearestTime(intervals, parsed ?? 0, seconds, minuteStep) ?? 0);
	const selected = $derived(
		parsed !== undefined && containsTime(intervals, parsed) && onMinuteStep(parsed, minuteStep)
			? parsed
			: undefined
	);
	const position = $derived(selected ?? fallback);
	const hour = $derived(Math.floor(position / 3600));
	const minute = $derived(Math.floor(position / 60) % 60);
	const second = $derived(position % 60);
	const period = $derived(Math.floor(hour / 12));
	const minuteAndSecond = $derived(position % 3600);

	const labels = $derived.by(() => {
		const { hour12, digits, twoDigits } = formatter;
		const numbers = Array.from({ length: 60 }, (_, index) => twoDigits.format(index));
		return {
			hours: hour12
				? Array.from({ length: 12 }, (_, index) => digits.format(index || 12))
				: numbers.slice(0, 24),
			minutes: numbers.filter((_, index) => index % minuteStep === 0),
			seconds: numbers
		};
	});

	function options(labels: string[], base: number, duration: number, offset: number, stride = 1) {
		return labels.map((label, index) => {
			const start = base + index * duration * stride;
			return {
				label,
				value: nearestTime(
					intervals,
					start + offset,
					seconds,
					minuteStep,
					start,
					start + duration - 1
				)
			};
		});
	}

	const hours = $derived(
		options(labels.hours, formatter.hour12 ? period * 43200 : 0, 3600, minuteAndSecond)
	);
	const minutes = $derived(options(labels.minutes, hour * 3600, 60, second, minuteStep));
	const secondOptions = $derived(options(labels.seconds, hour * 3600 + minute * 60, 1, 0));
	const periods = $derived(options(formatter.periods, 0, 43200, position % 43200));

	const columns = $derived.by(() => {
		const options = [
			{ label: 'Hours', options: hours, index: formatter.hour12 ? hour % 12 : hour },
			{ label: 'Minutes', options: minutes, index: minute / minuteStep }
		];
		if (seconds) options.push({ label: 'Seconds', options: secondOptions, index: second });
		if (formatter.hour12) options.push({ label: 'AM/PM', options: periods, index: period });
		return options;
	});

	function select(next: number) {
		choose(timeValue(next, seconds));
	}
</script>

<div class="time-columns">
	{#each columns as { label, options, index }, column (label)}
		<TimeColumn
			label={i18n.text(label)}
			{options}
			selected={selected === undefined ? undefined : index}
			choose={select}
			autofocus={autofocus && column === 0}
		/>
	{/each}
</div>

<style lang="sass">
.time-columns
	display: flex
	flex-wrap: wrap
	gap: .375rem
	min-inline-size: min(12rem, 100%)
</style>

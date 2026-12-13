<script lang="ts" module>
	export interface DateRange {
		start: string;
		end: string;
	}

	export interface DateRangePreset extends DateRange {
		label: string;
	}
</script>

<script lang="ts">
	import { setContext, untrack } from 'svelte';
	import Calendar from './Calendar.svelte';
	import DateField from '../internal/DateField.svelte';
	import {
		addDays,
		dateAllowed,
		dateRangeIssue,
		dateValue,
		monthStart,
		observeToday,
		parseDate,
		rangeEndAvailability,
		rangeEndContext,
		todayValue,
		type PrepareRangeEnd
	} from '../internal/date-values.ts';
	import { getLocale } from '../internal/locale.ts';

	interface Props {
		id?: string;
		label?: string;
		startLabel?: string;
		endLabel?: string;
		/** Gregorian start date in YYYY-MM-DD format, or an empty string. */
		start?: string;
		/** Gregorian end date in YYYY-MM-DD format, or an empty string. */
		end?: string;
		defaultStart?: string;
		defaultEnd?: string;
		startName?: string;
		endName?: string;
		form?: string;
		min?: string;
		max?: string;
		disabledDate?: (value: string) => boolean;
		/** Minimum range length in calendar days, including both endpoints. */
		minDays?: number;
		/** Maximum range length in calendar days, including both endpoints. */
		maxDays?: number;
		/** Reject ranges that contain a date rejected by disabledDate. */
		excludeDisabledDates?: boolean;
		disabled?: boolean;
		readonly?: boolean;
		required?: boolean;
		invalid?: boolean;
		hint?: string;
		placeholder?: string;
		locale?: string;
		weekStartsOn?: number;
		/** Supply custom ranges, or pass false to hide the built-in choices. */
		presets?: boolean | DateRangePreset[];
		/** Wait for Apply before committing calendar and preset selections. */
		confirm?: boolean;
		class?: string;
		'aria-describedby'?: string;
		onchange?: (value: DateRange) => void;
	}

	const i18n = getLocale();
	let {
		label = i18n.text('Date range'),
		defaultStart,
		defaultEnd,
		start = $bindable(defaultStart ?? ''),
		end = $bindable(defaultEnd ?? ''),
		min,
		max,
		disabledDate,
		minDays,
		maxDays,
		excludeDisabledDates = false,
		locale = i18n.locale,
		weekStartsOn,
		presets = true,
		confirm = false,
		onchange,
		...rest
	}: Props = $props();

	const initialStart = untrack(() => start);
	const initialEnd = untrack(() => end);
	let open = $state(false);
	let pending = $state<DateRange>();
	let today = $state(todayValue());
	const first = $derived(confirm ? (pending?.start ?? start) : start);
	const last = $derived(confirm ? (pending?.end ?? end) : end);
	const anchor = $derived.by(() => {
		if (!first || last) return;
		const date = parseDate(first);
		if (date && dateAllowed(first, min, max, disabledDate)) return date;
	});
	const rangeConstraints = $derived({ minDays, maxDays, excludeDisabledDates, disabledDate });
	let field: ReturnType<typeof DateField>;

	setContext<PrepareRangeEnd>(rangeEndContext, visibleRangeEnds);

	$effect(() => {
		if (open && (confirm || presets === true)) return observeToday((date) => (today = date));
	});
	$effect.pre(() => {
		if (!open || !confirm) pending = undefined;
	});

	const choices = $derived.by(() => {
		if (Array.isArray(presets)) return presets;
		if (!presets) return [];
		const end = today;
		const date = parseDate(end)!;
		return [
			{ label: i18n.text('Today'), start: end, end },
			{ label: i18n.text('Last 7 days'), start: dateValue(addDays(date, -6)), end },
			{ label: i18n.text('Last 30 days'), start: dateValue(addDays(date, -29)), end },
			{ label: i18n.text('This month'), start: dateValue(monthStart(date)), end }
		];
	});

	function commit(first: string, last: string) {
		field.setDates(first, last);
		open = false;
	}

	function setRange(first: string, last: string) {
		if (confirm) pending = { start: first, end: last };
		else if (!first || last) commit(first, last);
		else field.setDates(first);
	}

	function selectDate(date: string) {
		if (anchor) {
			const [start, end] = orderedRange(date);
			if (available(start, end)) setRange(start, end);
		} else {
			setRange(date, '');
		}
	}

	function orderedRange(date: string) {
		return first < date ? [first, date] : [date, first];
	}

	function availableDate(date: string) {
		return Boolean(parseDate(date) && dateAllowed(date, min, max, disabledDate));
	}

	function available(start: string, end: string) {
		return (
			availableDate(start) && availableDate(end) && !dateRangeIssue(start, end, rangeConstraints)
		);
	}

	function visibleRangeEnds(firstVisible: Date, lastVisible: Date) {
		if (!anchor) return;
		const minimum = min && parseDate(min);
		const maximum = max && parseDate(max);
		return rangeEndAvailability(
			anchor,
			minimum && minimum > firstVisible ? minimum : firstVisible,
			maximum && maximum < lastVisible ? maximum : lastVisible,
			rangeConstraints
		);
	}
</script>

<DateField
	{rangeConstraints}
	{label}
	{locale}
	{min}
	{max}
	{disabledDate}
	defaultStart={defaultStart ?? initialStart}
	defaultEnd={defaultEnd ?? initialEnd}
	bind:this={field}
	bind:start
	bind:end
	bind:open
	onchange={(start, end) => onchange?.({ start, end })}
	{...rest}
>
	<Calendar
		embedded
		months={2}
		rangeStart={first}
		rangeEnd={last}
		{min}
		{max}
		{disabledDate}
		{locale}
		{weekStartsOn}
		onselect={selectDate}
	/>
	<div class="sl-picker-actions date-actions">
		<button class="date-action" type="button" onclick={() => setRange('', '')}>
			{i18n.text('Clear')}
		</button>
		{#if choices.length}
			<div class="date-presets" role="group" aria-label={i18n.text('Date presets')}>
				{#each choices as preset, index (index)}
					<button
						class="date-action preset"
						type="button"
						disabled={!available(preset.start, preset.end)}
						onclick={() => setRange(preset.start, preset.end)}
					>
						{preset.label}
					</button>
				{/each}
			</div>
		{/if}
		{#if confirm}
			{#if presets !== true}
				<button
					class="date-action"
					type="button"
					disabled={!available(today, today)}
					onclick={() => {
						const date = todayValue();
						if (available(date, date)) setRange(date, date);
					}}
				>
					{i18n.text('Today')}
				</button>
			{/if}
			<button class="date-action" type="button" onclick={() => (open = false)}>
				{i18n.text('Cancel')}
			</button>
			<button
				class="date-action primary"
				type="button"
				disabled={Boolean((first || last) && !available(first, last))}
				onclick={() => commit(first, last)}
			>
				{i18n.text('Apply')}
			</button>
		{/if}
	</div>
</DateField>

<style lang="sass">
.date-presets
	display: flex
	flex-wrap: wrap
	gap: .25rem

.preset:enabled
	background: color-mix(in srgb, var(--accent-soft) 64%, transparent)
</style>

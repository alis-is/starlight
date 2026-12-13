<script lang="ts">
	import { untrack } from 'svelte';
	import TimeField from '../internal/TimeField.svelte';
	import TimeOptions from '../internal/TimeOptions.svelte';
	import TimePanel from '../internal/TimePanel.svelte';
	import type { TimeFieldPart } from '../internal/TimeTextInput.svelte';
	import {
		clampDate,
		dateAllowed,
		dateFormatter,
		observeDateChange,
		observeToday,
		parseDate,
		stepDate,
		todayValue
	} from '../internal/date-values.ts';
	import { getLocale } from '../internal/locale.ts';
	import {
		containsTime,
		intersectTimeIntervals,
		isTimePart,
		localTime,
		nearestTime,
		normalizeMinuteStep,
		onMinuteStep,
		parseTime,
		stepTime,
		timeFormatter,
		timeValue,
		type TimeFormat,
		type TimeInterval
	} from '../internal/time-values.ts';
	import {
		timeZoneClock,
		type TimeDisambiguation,
		type TimeZoneClock
	} from '../internal/time-zone.ts';
	import Calendar from './Calendar.svelte';

	interface Props {
		/** Local date and time in YYYY-MM-DDTHH:mm or YYYY-MM-DDTHH:mm:ss form. */
		value?: string;
		defaultValue?: string;
		min?: string;
		max?: string;
		format?: TimeFormat;
		seconds?: boolean;
		/** Available minutes start at 0 each hour and advance by this many minutes. */
		minuteStep?: number;
		/** Keep popup selections pending until Apply is pressed. */
		confirm?: boolean;
		/** IANA time zone for the wall time. An empty zone uses local time. */
		timeZone?: string;
		defaultTimeZone?: string;
		/** Show a time zone selector with these IANA time zone identifiers. */
		timeZones?: readonly string[];
		/** Include the selected zone in form data under this name. */
		timeZoneName?: string;
		/** Include the resolved UTC instant in form data under this name when a zone is selected. */
		instantName?: string;
		/** Resolve repeated times after clocks move back. Skipped times are always unavailable. */
		disambiguation?: TimeDisambiguation;
		locale?: string;
		weekStartsOn?: number;
		disabledDate?: (value: string) => boolean;
		id?: string;
		name?: string;
		form?: string;
		label?: string;
		hint?: string;
		disabled?: boolean;
		required?: boolean;
		invalid?: boolean;
		class?: string;
		'aria-describedby'?: string;
		onchange?: (value: string) => void;
		ontimezonechange?: (timeZone: string) => void;
	}

	const i18n = getLocale();
	let {
		defaultValue,
		value = $bindable(defaultValue ?? ''),
		min = '',
		max = '',
		format,
		seconds,
		minuteStep = 1,
		confirm = false,
		defaultTimeZone,
		timeZone = $bindable(defaultTimeZone ?? ''),
		timeZones,
		timeZoneName,
		instantName,
		disambiguation = 'earlier',
		locale,
		weekStartsOn,
		disabledDate,
		id,
		name,
		form,
		label,
		hint,
		disabled,
		required,
		invalid,
		class: klass,
		'aria-describedby': description,
		onchange,
		ontimezonechange
	}: Props = $props();

	const initial = untrack(() => value);
	const initialZone = untrack(() => timeZone);
	const resetValue = $derived(defaultValue ?? initial);
	const region = $derived(locale ?? i18n.locale);
	const dates = $derived(dateFormatter(region));
	const withSeconds = $derived(
		seconds ?? [value, resetValue, min, max].some((dateTime) => dateTime.length === 19)
	);
	const formatter = $derived(timeFormatter(region, format, withSeconds));
	const step = $derived(normalizeMinuteStep(minuteStep));
	const minimum = $derived(split(min));
	const maximum = $derived(split(max));
	const invalidMessage = $derived(i18n.text('Enter a valid date and time'));
	const fieldLabel = $derived(label ?? i18n.text('Date and time'));
	let open = $state(false);
	let draft = $state<string>();
	let draftZone = $state<string>();
	let revision = $state(0);
	const selected = $derived((confirm ? draft : undefined) ?? value);
	const selectedZone = $derived((confirm ? draftZone : undefined) ?? timeZone);
	const committedClock = $derived(timeZone ? timeZoneClock(timeZone) : undefined);
	const panelClock = $derived(
		selectedZone === timeZone
			? committedClock
			: selectedZone
				? timeZoneClock(selectedZone)
				: undefined
	);
	let today = $state(untrack(() => panelClock?.local().date ?? todayValue()));
	const parts = $derived(split(selected));
	const date = $derived(parts?.date ?? clampDate(today, minimum?.date, maximum?.date));
	const intervals = $derived(intervalsFor(date, panelClock));
	const draftMessage = $derived(validate(selected, selectedZone, panelClock));
	const zones = $derived(
		[...new Set([timeZone, selectedZone, ...(timeZones ?? [])])].filter(Boolean)
	);
	const instant = $derived.by(() => {
		if (!instantName || !committedClock) return '';
		const parsed = split(value);
		return parsed ? committedClock.instant(parsed.date, parsed.stamp, disambiguation) : '';
	});

	$effect(() => {
		if (!open) return;
		const clock = panelClock;
		const update = (day: string) => (today = day);
		return clock
			? observeDateChange(() => clock.local().date, clock.untilNextDay, update)
			: observeToday(update);
	});

	function split(dateTime: string) {
		const date = dateTime.slice(0, 10);
		const time = dateTime.slice(11);
		const stamp = parseTime(time);
		if (dateTime[10] === 'T' && parseDate(date) && stamp !== undefined)
			return { date, time, stamp };
	}

	function dayBounds(day: string): TimeInterval[] {
		if (!dateAllowed(day, minimum?.date, maximum?.date, disabledDate)) return [];
		const start = minimum?.date === day ? minimum.stamp : 0;
		const end = maximum?.date === day ? maximum.stamp : 86399;
		return start <= end ? [[start, end]] : [];
	}

	function intervalsFor(day: string, clock: TimeZoneClock | undefined) {
		const bounds = dayBounds(day);
		return clock && bounds.length
			? intersectTimeIntervals(bounds, clock.intervals(day, disambiguation === 'reject'))
			: bounds;
	}

	function dayUnavailable(day: string) {
		return nearestTime(intervalsFor(day, panelClock), 0, withSeconds, step) === undefined;
	}

	function validate(next: string, zone = timeZone, clock = committedClock) {
		if (invalid) return invalidMessage;
		if (zone && !clock) return i18n.text('Choose a valid time zone');
		if (!next) return '';
		const parsed = split(next);
		if (!parsed) return invalidMessage;
		if (!containsTime(dayBounds(parsed.date), parsed.stamp))
			return i18n.text('Choose a date and time within the allowed range');
		if (!onMinuteStep(parsed.stamp, step))
			return i18n.text('Choose a time that matches the minute interval');
		if (!clock) return '';
		const matches = clock.candidates(parsed.date, parsed.stamp).length;
		if (!matches) return i18n.text('This time is skipped when clocks move forward');
		if (matches > 1 && disambiguation === 'reject')
			return i18n.text('This time occurs twice when clocks move back');
		return '';
	}

	function display(next: string) {
		const parsed = split(next);
		return parsed ? `${dates.display(parsed.date)} · ${formatter.display(parsed.time)}` : next;
	}

	function textParts(text: string) {
		for (const divider of text.matchAll(/T|\s*·\s*|,\s*|\s+/g)) {
			const dateText = text.slice(0, divider.index);
			const date = dates.parse(dateText);
			if (!date) continue;
			const timeStart = divider.index + divider[0].length;
			const timeText = text.slice(timeStart);
			const time = formatter.parse(timeText);
			if (time) return { date, time, dateText, timeText, timeStart };
		}
	}

	function parse(text: string) {
		if (!text.trim()) return '';
		const parsed = textParts(text);
		if (parsed) return `${parsed.date}T${parsed.time}`;
	}

	function segments(text: string) {
		const parsed = textParts(text || display(`${date}T00:00`));
		if (!parsed) return [];
		return [
			...dates.segments(parsed.dateText),
			...formatter.segments(parsed.timeText).map(({ part, start, end }) => ({
				part,
				start: start + parsed.timeStart,
				end: end + parsed.timeStart
			}))
		];
	}

	function stepPart(next: string, part: TimeFieldPart, direction: 1 | -1) {
		if (timeZone && !committedClock) return;
		const parsed = split(next);
		const currentDay =
			parsed?.date ??
			clampDate(committedClock?.local().date ?? todayValue(), minimum?.date, maximum?.date);
		if (isTimePart(part)) {
			const time = stepTime(
				parsed?.time ?? '',
				part,
				direction,
				intervalsFor(currentDay, committedClock),
				withSeconds,
				step
			);
			if (time !== undefined) return `${currentDay}T${time}`;
			return;
		}
		const day = parsed ? stepDate(currentDay, part, direction) : currentDay;
		if (!day) return;
		return dateWithTime(day, parsed?.stamp ?? 0, committedClock);
	}

	function change(next: string, notify = true) {
		if (next === value) return;
		value = next;
		if (notify) onchange?.(next);
	}

	function choose(next: string) {
		if (confirm) draft = next;
		else {
			revision += 1;
			change(next);
		}
	}

	function dateWithTime(day: string, stamp: number, clock: TimeZoneClock | undefined) {
		const next = nearestTime(intervalsFor(day, clock), stamp, withSeconds, step);
		if (next !== undefined) return `${day}T${timeValue(next, withSeconds)}`;
	}

	function chooseDate(day: string, stamp = parts?.stamp ?? 0) {
		const next = dateWithTime(day, stamp, panelClock);
		if (next) choose(next);
	}

	function chooseZone(next: string) {
		if (confirm) draftZone = next;
		else if (next !== timeZone) {
			timeZone = next;
			ontimezonechange?.(next);
		}
	}

	function now() {
		const current = panelClock?.local() ?? { date: todayValue(), stamp: localTime() };
		chooseDate(current.date, current.stamp);
	}

	function apply() {
		if (draftMessage) return;
		const valueChanged = selected !== value;
		const zoneChanged = selectedZone !== timeZone;
		revision += 1;
		const next = selected;
		const zone = selectedZone;
		value = next;
		timeZone = zone;
		if (valueChanged) onchange?.(next);
		if (zoneChanged) ontimezonechange?.(zone);
		open = false;
	}
</script>

{#if timeZoneName}<input
		type="hidden"
		name={timeZoneName}
		{form}
		{disabled}
		value={timeZone}
	/>{/if}
{#if instantName}<input type="hidden" name={instantName} {form} {disabled} value={instant} />{/if}
<TimeField
	bind:open
	{id}
	{form}
	label={fieldLabel}
	popupLabel={i18n.text('Choose date and time')}
	{hint}
	{disabled}
	{required}
	{invalid}
	class={klass}
	{description}
	calendar
	onclose={() => {
		draft = undefined;
		draftZone = undefined;
	}}
	onreset={() => (timeZone = defaultTimeZone ?? initialZone)}
	fields={[
		{
			value,
			defaultValue: resetValue,
			name,
			label: fieldLabel || i18n.text('Date and time'),
			placeholder: `${dates.placeholder} · ${formatter.placeholder}`,
			invalidMessage,
			revision,
			display,
			parse,
			segments,
			step: stepPart,
			validate,
			change
		}
	]}
>
	<TimePanel
		close={() => (open = false)}
		clear={() => choose('')}
		{now}
		nowDisabled={dayUnavailable(today)}
		apply={confirm ? apply : undefined}
		applyDisabled={!!draftMessage}
		message={confirm || selectedZone ? draftMessage : undefined}
	>
		<div class="date-time-panel">
			<Calendar
				value={parts?.date ?? ''}
				min={minimum?.date}
				max={maximum?.date}
				disabledDate={dayUnavailable}
				locale={region}
				todayOverride={panelClock ? today : undefined}
				{weekStartsOn}
				onselect={chooseDate}
				embedded
			/>
			<div class="date-time-options">
				<p>{i18n.text('Time')}</p>
				<TimeOptions
					value={parts?.time ?? ''}
					{intervals}
					{formatter}
					seconds={withSeconds}
					minuteStep={step}
					choose={(time) => choose(`${date}T${time}`)}
				/>
			</div>
		</div>
		{#if timeZones?.length}
			<label class="date-time-zone">
				<span>{i18n.text('Time zone')}</span>
				<select
					class="sl-control"
					value={selectedZone}
					onchange={(event) => chooseZone(event.currentTarget.value)}
				>
					<option value="">{i18n.text('Local time')}</option>
					{#each zones as zone (zone)}
						<option value={zone}>{zone}</option>
					{/each}
				</select>
			</label>
		{/if}
	</TimePanel>
</TimeField>

<style lang="sass">
.date-time-panel
	display: grid
	grid-template-columns: minmax(0, 1fr) minmax(12rem, auto)
	align-items: start
	gap: .75rem

	@media (max-width: 600px)
		grid-template-columns: minmax(0, 1fr)

.date-time-options
	align-self: stretch
	padding: .5rem .125rem .5rem .75rem
	border-inline-start: 1px solid var(--sl-border)

	p
		margin: .125rem 0 .75rem
		font-size: .875rem
		font-weight: 650

	@media (max-width: 600px)
		padding-inline: 0
		padding-block: .625rem 0
		border-inline-start: 0
		border-block-start: 1px solid var(--sl-border)

.date-time-zone
	display: grid
	gap: .25rem
	margin-block-start: .625rem
	font-size: .8125rem
	font-weight: 650

	select
		min-inline-size: 0
		max-inline-size: 100%
		min-block-size: 2rem
		padding: 0 .5rem
		font: inherit

		@media (pointer: coarse)
			min-block-size: var(--sl-touch-target)
</style>

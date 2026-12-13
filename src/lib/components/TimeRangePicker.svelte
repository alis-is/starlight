<script lang="ts">
	import { untrack } from 'svelte';
	import TimeField from '../internal/TimeField.svelte';
	import TimeOptions from '../internal/TimeOptions.svelte';
	import TimePanel from '../internal/TimePanel.svelte';
	import { getLocale } from '../internal/locale.ts';
	import {
		containsTime,
		isTimePart,
		localTime,
		nearestTime,
		normalizeMinuteStep,
		onMinuteStep,
		parseTime,
		rangeIntervals,
		stepTime,
		timeFormatter,
		timeIntervals,
		timeValue,
		type TimeFormat
	} from '../internal/time-values.ts';

	type Endpoint = 'start' | 'end';
	const endpoints: Endpoint[] = ['start', 'end'];

	interface Props {
		/** Start and end are local times in HH:mm or HH:mm:ss form. */
		start?: string;
		end?: string;
		defaultStart?: string;
		defaultEnd?: string;
		startName?: string;
		endName?: string;
		startLabel?: string;
		endLabel?: string;
		min?: string;
		max?: string;
		format?: TimeFormat;
		seconds?: boolean;
		/** Available minutes start at 0 each hour and advance by this many minutes. */
		minuteStep?: number;
		/** Minimum elapsed minutes, counting an earlier end time as the next day. */
		minDuration?: number;
		/** Maximum elapsed minutes, counting an earlier end time as the next day. */
		maxDuration?: number;
		/** Keep popup selections pending until Apply is pressed. */
		confirm?: boolean;
		locale?: string;
		id?: string;
		form?: string;
		label?: string;
		hint?: string;
		disabled?: boolean;
		required?: boolean;
		invalid?: boolean;
		class?: string;
		'aria-describedby'?: string;
		onchange?: (range: { start: string; end: string }) => void;
	}

	const uid = $props.id();
	const i18n = getLocale();
	let {
		defaultStart,
		defaultEnd,
		start = $bindable(defaultStart ?? ''),
		end = $bindable(defaultEnd ?? ''),
		startName,
		endName,
		startLabel,
		endLabel,
		min = '',
		max = '',
		format,
		seconds,
		minuteStep = 1,
		minDuration,
		maxDuration,
		confirm = false,
		locale,
		id,
		form,
		label,
		hint,
		disabled,
		required,
		invalid,
		class: klass,
		'aria-describedby': description,
		onchange
	}: Props = $props();

	const initial = untrack(() => ({ start, end }));
	const resetStart = $derived(defaultStart ?? initial.start);
	const resetEnd = $derived(defaultEnd ?? initial.end);
	const withSeconds = $derived(
		seconds ?? [start, end, resetStart, resetEnd, min, max].some((time) => time.length === 8)
	);
	const formatter = $derived(timeFormatter(locale ?? i18n.locale, format, withSeconds));
	const intervals = $derived(timeIntervals(min, max));
	const step = $derived(normalizeMinuteStep(minuteStep));
	const invalidMessage = $derived(i18n.text('Enter a valid time'));
	const fieldLabel = $derived(label ?? i18n.text('Time range'));
	const labels = $derived({
		start: startLabel ?? i18n.text('Start time'),
		end: endLabel ?? i18n.text('End time')
	});
	const overnight = $derived.by(() => {
		const startTime = parseTime(start);
		const endTime = parseTime(end);
		return startTime !== undefined && endTime !== undefined && endTime < startTime;
	});
	const message = $derived([hint, overnight && i18n.text('Next day')].filter(Boolean).join(' · '));
	let open = $state(false);
	let active = $state<Endpoint>('start');
	let slide = $state(false);
	let draftStart = $state<string>();
	let draftEnd = $state<string>();
	let revisions = $state({ start: 0, end: 0 });
	const selectedStart = $derived((confirm ? draftStart : undefined) ?? start);
	const selectedEnd = $derived((confirm ? draftEnd : undefined) ?? end);
	const optionsIntervals = $derived(
		intervalsFor(active, active === 'start' ? selectedEnd : selectedStart)
	);
	const draftMessage = $derived(
		validate(selectedStart, 'start', selectedEnd) || validate(selectedEnd, 'end', selectedStart)
	);

	function intervalsFor(endpoint: Endpoint, other: string) {
		return rangeIntervals(intervals, other, endpoint, minDuration, maxDuration);
	}

	function validate(next: string, endpoint: Endpoint, other = endpoint === 'start' ? end : start) {
		if (invalid) return invalidMessage;
		if (!next) {
			if (other)
				return i18n.text(endpoint === 'start' ? 'Choose a start time' : 'Choose an end time');
			return '';
		}
		const parsed = parseTime(next);
		if (parsed === undefined) return invalidMessage;
		if (!containsTime(intervals, parsed))
			return i18n.text('Choose a time within the allowed range');
		if (!onMinuteStep(parsed, step))
			return i18n.text('Choose a time that matches the minute interval');
		return containsTime(intervalsFor(endpoint, other), parsed)
			? ''
			: i18n.text('Choose a range within the allowed duration');
	}

	function change(nextStart: string, nextEnd: string, notify = true) {
		if (nextStart === start && nextEnd === end) return;
		start = nextStart;
		end = nextEnd;
		if (notify) onchange?.({ start, end });
	}

	function choose(endpoint: Endpoint, next: string) {
		if (confirm) {
			if (endpoint === 'start') draftStart = next;
			else draftEnd = next;
		} else {
			revisions[endpoint] += 1;
			if (endpoint === 'start') change(next, end);
			else change(start, next);
		}
	}

	function clear() {
		if (confirm) {
			draftStart = '';
			draftEnd = '';
		} else {
			revisions.start += 1;
			revisions.end += 1;
			change('', '');
		}
	}

	function now() {
		const next = nearestTime(optionsIntervals, localTime(), withSeconds, step);
		if (next !== undefined) choose(active, timeValue(next, withSeconds));
	}

	function apply() {
		if (draftMessage) return;
		revisions.start += 1;
		revisions.end += 1;
		change(selectedStart, selectedEnd);
		open = false;
	}

	function selectEndpoint(endpoint: Endpoint) {
		if (active === endpoint) return;
		slide = open;
		active = endpoint;
	}

	function navigate(
		event: KeyboardEvent & { currentTarget: HTMLButtonElement },
		endpoint: Endpoint
	) {
		const { key } = event;
		if (!['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(key)) return;
		event.preventDefault();
		const next = key === 'Home' ? 'start' : key === 'End' || endpoint === 'start' ? 'end' : 'start';
		selectEndpoint(next);
		event.currentTarget.parentElement
			?.querySelector<HTMLButtonElement>(`[data-endpoint="${next}"]`)
			?.focus();
	}
</script>

<TimeField
	bind:open
	{id}
	{form}
	label={fieldLabel}
	popupLabel={i18n.text('Choose time range')}
	hint={message}
	{disabled}
	{required}
	{invalid}
	class={klass}
	{description}
	onentryopen={(index) => selectEndpoint(endpoints[index])}
	onclose={() => {
		slide = false;
		draftStart = undefined;
		draftEnd = undefined;
	}}
	fields={endpoints.map((endpoint) => ({
		...formatter,
		value: endpoint === 'start' ? start : end,
		defaultValue: endpoint === 'start' ? resetStart : resetEnd,
		name: endpoint === 'start' ? startName : endName,
		label: labels[endpoint],
		invalidMessage,
		revision: revisions[endpoint],
		step: (value, part, direction) =>
			isTimePart(part)
				? stepTime(
						value,
						part,
						direction,
						intervalsFor(endpoint, endpoint === 'start' ? end : start),
						withSeconds,
						step
					)
				: undefined,
		validate: (next) => validate(next, endpoint),
		change: (next, notify) =>
			endpoint === 'start' ? change(next, end, notify) : change(start, next, notify)
	}))}
>
	<TimePanel
		close={() => (open = false)}
		{clear}
		{now}
		nowDisabled={nearestTime(optionsIntervals, 0, withSeconds, step) === undefined}
		apply={confirm ? apply : undefined}
		applyDisabled={!!draftMessage}
		message={confirm ? draftMessage : undefined}
	>
		<div class="time-tabs" role="tablist" aria-label={fieldLabel || i18n.text('Time range')}>
			{#each endpoints as endpoint (endpoint)}
				<button
					type="button"
					role="tab"
					id={`${uid}-${endpoint}-tab`}
					data-endpoint={endpoint}
					data-autofocus={active === endpoint ? '' : undefined}
					tabindex={active === endpoint ? 0 : -1}
					aria-selected={active === endpoint}
					aria-controls={`${uid}-${endpoint}-panel`}
					onclick={() => selectEndpoint(endpoint)}
					onkeydown={(event) => navigate(event, endpoint)}
				>
					{labels[endpoint]}
				</button>
			{/each}
		</div>
		{#each endpoints as endpoint (endpoint)}
			<div
				id={`${uid}-${endpoint}-panel`}
				role="tabpanel"
				aria-labelledby={`${uid}-${endpoint}-tab`}
				hidden={active !== endpoint}
			>
				{#if active === endpoint}
					<div class:slide style:--_x={endpoint === 'end' ? '5px' : '-5px'}>
						<TimeOptions
							value={endpoint === 'start' ? selectedStart : selectedEnd}
							intervals={optionsIntervals}
							{formatter}
							seconds={withSeconds}
							minuteStep={step}
							choose={(next) => choose(endpoint, next)}
						/>
					</div>
				{/if}
			</div>
		{/each}
	</TimePanel>
</TimeField>

<style lang="sass">
.time-tabs
	display: grid
	grid-template-columns: repeat(2, minmax(0, 1fr))
	gap: .1875rem
	margin-block-end: .75rem
	padding: .1875rem
	border-radius: .5rem
	background: var(--input-background-color)

	button
		min-block-size: 2rem
		padding: .25rem .5rem
		border: 0
		border-radius: .375rem
		background: none
		color: var(--sl-muted, var(--hint-color))
		font: inherit
		font-size: .8125rem
		font-weight: 650
		overflow-wrap: anywhere
		cursor: pointer
		touch-action: manipulation

		@media (prefers-reduced-motion: no-preference)
			transition: background-color var(--sl-duration), color var(--sl-duration)

		&:hover, &[aria-selected="true"]
			background: var(--accent-soft)
			color: color-mix(in srgb, var(--accent) 78%, var(--text-color))

		&:enabled:active
			background-color: var(--sl-pressed)

		&:focus-visible
			outline: var(--sl-focus-ring)
			outline-offset: -2px

		@media (pointer: coarse)
			min-block-size: var(--sl-touch-target, 44px)

		@media (forced-colors: active)
			&[aria-selected="true"]
				forced-color-adjust: none
				background: Highlight
				color: HighlightText

@media (prefers-reduced-motion: no-preference)
	.slide
		animation: slide var(--sl-duration) linear

		&:dir(rtl)
			--_dir: -1

	@keyframes slide
		from
			opacity: 0
			translate: calc(var(--_x) * var(--_dir, 1))
</style>

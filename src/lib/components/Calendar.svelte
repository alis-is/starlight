<script lang="ts">
	import { getContext, tick, untrack } from 'svelte';
	import {
		addDays,
		addMonths,
		clampDate,
		dateAllowed,
		dateValue,
		firstDate,
		firstWeekday,
		lastDate,
		monthLength,
		monthStart,
		observeToday,
		parseDate,
		rangeEndContext,
		todayValue,
		utcDate,
		type PrepareRangeEnd
	} from '../internal/date-values.ts';
	import { getLocale } from '../internal/locale.ts';
	import { dateTimeFormat, numberFormat } from '../internal/intl.ts';
	import { syncFormReset } from '../internal/form-reset.ts';
	import FieldMessage from '../internal/FieldMessage.svelte';

	interface Props {
		value?: string;
		defaultValue?: string;
		name?: string;
		form?: string;
		required?: boolean;
		invalid?: boolean;
		hint?: string;
		min?: string;
		max?: string;
		disabled?: boolean;
		disabledDate?: (value: string) => boolean;
		locale?: string;
		/** Day to display first, from 0 (Sunday) to 6 (Saturday). */
		weekStartsOn?: number;
		onselect?: (value: string) => void;
		onchange?: (value: string) => void;
		class?: string;
		autoFocus?: boolean;
		embedded?: boolean;
		months?: 1 | 2;
		rangeStart?: string;
		rangeEnd?: string;
		/** Additional unavailable dates while choosing a range end. */
		disabledEndDate?: (value: string) => boolean;
		/** Override the local current date with a YYYY-MM-DD date from another time zone. */
		todayOverride?: string;
	}

	const i18n = getLocale();
	const prepareRangeEnd = getContext<PrepareRangeEnd | undefined>(rangeEndContext);
	let {
		defaultValue,
		value = $bindable(defaultValue ?? ''),
		name,
		form,
		required = false,
		invalid = false,
		hint = '',
		min = firstDate,
		max = lastDate,
		disabled,
		disabledDate,
		locale = i18n.locale,
		weekStartsOn,
		onselect,
		onchange,
		class: klass,
		autoFocus,
		embedded,
		months = 1,
		rangeStart,
		rangeEnd,
		disabledEndDate,
		todayOverride
	}: Props = $props();

	const uid = $props.id();
	const initialValue = untrack(() => value);
	const hintId = `${uid}-hint`;
	let localToday = $state(todayValue());
	const override = $derived(todayOverride && parseDate(todayOverride) ? todayOverride : undefined);
	const today = $derived(override ?? localToday);
	const dateOptions = { calendar: 'gregory', timeZone: 'UTC' } as const;
	const monthFormatter = $derived(
		dateTimeFormat(locale, { ...dateOptions, month: 'long', year: 'numeric' })
	);
	const monthNameFormatter = $derived(dateTimeFormat(locale, { ...dateOptions, month: 'long' }));
	const dayFormatter = $derived(dateTimeFormat(locale, { ...dateOptions, dateStyle: 'full' }));
	const dayNumbers = $derived.by(() => {
		const { format } = numberFormat(locale, { useGrouping: false });
		return Array.from({ length: 31 }, (_, index) => format(index + 1));
	});
	const firstDay = $derived(
		weekStartsOn === undefined ? firstWeekday(locale) : ((Math.trunc(weekStartsOn) % 7) + 7) % 7
	);
	const weekdays = $derived.by(() => {
		const short = dateTimeFormat(locale, { ...dateOptions, weekday: 'short' });
		const long = dateTimeFormat(locale, { ...dateOptions, weekday: 'long' });
		return Array.from({ length: 7 }, (_, index) => {
			const day = utcDate(2023, 0, 1 + ((index + firstDay) % 7));
			return { short: short.format(day), long: long.format(day) };
		});
	});
	const minDate = $derived(parseDate(min));
	const maxDate = $derived(parseDate(max));
	const minimum = $derived(minDate ? min : firstDate);
	const maximum = $derived(maxDate ? max : lastDate);
	const minMonth = $derived(monthStart(minDate ?? utcDate(1, 0, 1)));
	const maxMonth = $derived(monthStart(maxDate ?? utcDate(9999, 11, 1)));
	const selected = $derived(rangeStart || rangeEnd || value);
	const rangeMode = $derived(rangeStart !== undefined || rangeEnd !== undefined);

	let root = $state<HTMLDivElement>();
	let formControl = $state<HTMLInputElement>();
	let validationShown = $state(false);
	let wide = $state(false);
	// A one-month calendar never needs an observer. Only the breakpoint affects rendering.
	$effect(() => {
		const calendar = root;
		if (!calendar || months !== 2) return;
		const fitsTwoMonths = () => calendar.clientWidth >= 480;
		const measure = () => (wide = fitsTwoMonths());
		// The parent may still be opening its popover during this effect.
		void tick().then(measure);
		// Adding a month changes the observed block size and the popover height.
		// Apply later breakpoint crossings after the observer delivery cycle.
		let frame = 0;
		const observer = new ResizeObserver(() => {
			if (fitsTwoMonths() !== wide) frame = requestAnimationFrame(measure);
		});
		observer.observe(calendar);
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
		};
	});
	let hoverDay = $state('');
	let choosingMonth = $state(false);
	const initialDay = untrack(selectedDate);
	let viewed = $state(monthStart(parseDate(initialDay)!));
	let focusDay = $state(initialDay);
	let movement = $state(0);
	const dual = $derived(months === 2 && wide && minMonth < maxMonth);
	const shown = $derived(dual ? 2 : 1);
	const latestView = $derived(dual ? addMonths(maxMonth, -1) : maxMonth);
	const viewMonth = $derived(boundView(viewed));
	const viewKey = $derived(dateValue(viewMonth));
	const secondMonth = $derived(addMonths(viewMonth, 1));
	const viewMonths = $derived(dual ? [viewMonth, secondMonth] : [viewMonth]);
	const nextView = $derived(addMonths(viewMonth, shown));
	const endAvailable = $derived(
		!disabled && rangeStart && !rangeEnd
			? prepareRangeEnd?.(viewMonth, addDays(nextView, -1))
			: undefined
	);
	const title = $derived(
		dual ? monthFormatter.formatRange(viewMonth, secondMonth) : monthFormatter.format(viewMonth)
	);
	const activeDay = $derived.by(() => {
		if (monthVisible(parseDate(focusDay))) return focusDay;
		for (const date of [selected, today]) {
			if (monthVisible(parseDate(date)) && canSelect(date)) return date;
		}
		for (let date = viewMonth; date < nextView; date = addDays(date, 1)) {
			const key = dateValue(date);
			if (canSelect(key, date)) return key;
		}
		return viewKey;
	});
	const previewDay = $derived.by(() => {
		if (!rangeStart || rangeEnd) return '';
		const day = hoverDay || (monthVisible(parseDate(focusDay)) ? focusDay : '');
		return day && canSelect(day) ? day : '';
	});
	const endpoint = $derived(rangeMode ? rangeStart : value);
	const band = $derived.by(() => {
		const bound = rangeEnd || previewDay;
		if (!rangeStart || !bound) return;
		const [first, last] = rangeStart < bound ? [rangeStart, bound] : [bound, rangeStart];
		return { first, last, state: rangeEnd ? 'selected' : 'preview' };
	});
	const validationMessage = $derived.by(() => {
		if (disabled) return '';
		if (invalid) return hint || i18n.text('Enter a valid date.');
		if (!value) return required ? i18n.text('Choose a date.') : '';
		return parseDate(value) && canSelect(value) ? '' : i18n.text('This date is unavailable.');
	});
	const message = $derived((validationShown && validationMessage) || hint);
	const isInvalid = $derived(invalid || Boolean(validationShown && validationMessage));

	$effect(() => formControl?.setCustomValidity(validationMessage));

	$effect(() => {
		if (!override) return observeToday((date) => (localToday = date));
	});

	let previousToday = untrack(() => today);
	let previousSelection = untrack(() => selected);
	$effect.pre(() => {
		const date = today;
		const selection = selected;
		untrack(() => {
			if (
				(selection !== previousSelection && parseDate(selection)) ||
				(date !== previousToday &&
					!parseDate(selection) &&
					focusDay === clampDate(previousToday, minimum, maximum))
			) {
				revealDay(selectedDate());
			}
		});
		previousToday = date;
		previousSelection = selection;
	});

	$effect(() => {
		if (autoFocus) untrack(() => void focus());
	});

	let renderedView = '';
	$effect.pre(() => {
		// Keep the day focused if its table is replaced during navigation or resizing.
		const layout = `${viewKey}-${shown}`;
		if (layout !== renderedView && root?.querySelector('.calendar-day:focus')) void focus();
		renderedView = layout;
	});

	function selectedDate() {
		return clampDate(parseDate(selected) ? selected : today, minimum, maximum);
	}

	function boundView(month: Date) {
		if (month < minMonth || minMonth > latestView) return minMonth;
		return month > latestView ? latestView : month;
	}

	function monthVisible(date: Date | undefined) {
		return date !== undefined && date >= viewMonth && date < nextView;
	}

	function canSelect(day: string, date?: Date) {
		return (
			!disabled &&
			dateAllowed(day, minimum, maximum, endAvailable ? undefined : disabledDate) &&
			(!endAvailable || endAvailable(date ?? parseDate(day)!, day)) &&
			!(rangeStart && !rangeEnd && disabledEndDate?.(day))
		);
	}

	function placeView(month: Date) {
		const next = boundView(monthStart(month));
		movement = Math.sign(next.getTime() - viewMonth.getTime());
		viewed = next;
		hoverDay = '';
	}

	function revealDay(day: string) {
		const date = parseDate(day);
		if (!date) return;
		if (!monthVisible(date)) {
			placeView(addMonths(date, day > viewKey ? 1 - shown : 0));
		}
		focusDay = day;
	}

	export async function focus() {
		await tick();
		root?.querySelector<HTMLButtonElement>(`[data-date="${activeDay}"]`)?.focus({
			preventScroll: true
		});
	}

	function navigate(month: Date) {
		const day = parseDate(activeDay)!.getUTCDate();
		placeView(month);
		focusDay = clampDate(
			dateValue(addDays(viewMonth, Math.min(day, monthLength(viewMonth)) - 1)),
			minimum,
			maximum
		);
	}

	function changeYear(event: Event & { currentTarget: HTMLInputElement }) {
		const year = event.currentTarget.valueAsNumber;
		if (Number.isFinite(year)) {
			const targetYear = Math.max(
				minMonth.getUTCFullYear(),
				Math.min(maxMonth.getUTCFullYear(), Math.trunc(year))
			);
			navigate(utcDate(targetYear, viewMonth.getUTCMonth(), 1));
		}
		event.currentTarget.value = String(viewMonth.getUTCFullYear());
	}

	function select(day: string) {
		if (!canSelect(day)) return;
		if (!rangeMode && value !== day) {
			value = day;
			onchange?.(day);
		}
		onselect?.(day);
	}

	function resetSelection() {
		value = defaultValue ?? initialValue;
		validationShown = false;
		const day = selectedDate();
		placeView(parseDate(day)!);
		focusDay = day;
	}

	function onDayKey(event: KeyboardEvent, key: string) {
		if (event.altKey || event.metaKey || event.ctrlKey) return;
		const date = parseDate(key)!;
		let next: Date;
		switch (event.key) {
			case 'ArrowLeft':
			case 'ArrowRight': {
				const rtl = root && getComputedStyle(root).direction === 'rtl';
				const offset = event.key === 'ArrowLeft' ? -1 : 1;
				next = addDays(date, rtl ? -offset : offset);
				break;
			}
			case 'ArrowUp':
			case 'ArrowDown':
				next = addDays(date, event.key === 'ArrowUp' ? -7 : 7);
				break;
			case 'Home':
			case 'End': {
				const weekday = (date.getUTCDay() - firstDay + 7) % 7;
				next = addDays(date, (event.key === 'Home' ? 0 : 6) - weekday);
				break;
			}
			case 'PageUp':
			case 'PageDown':
				next = addMonths(date, (event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1));
				break;
			default:
				return;
		}
		event.preventDefault();
		const year = next.getUTCFullYear();
		revealDay(
			year < 1 ? minimum : year > 9999 ? maximum : clampDate(dateValue(next), minimum, maximum)
		);
		void focus();
	}

	function rows(month: Date) {
		const offset = (month.getUTCDay() - firstDay + 7) % 7;
		const last = monthLength(month);
		return Array.from({ length: 6 }, (_, week) =>
			Array.from({ length: 7 }, (_, weekday) => {
				const day = week * 7 + weekday - offset + 1;
				if (day < 1 || day > last) return;
				const date = addDays(month, day - 1);
				return {
					date,
					key: dateValue(date),
					label: dayFormatter.format(date),
					number: dayNumbers[day - 1]
				};
			})
		);
	}

	function eventDay(event: Event) {
		return (event.target as HTMLElement).dataset?.date;
	}

	function rangeState(day: string) {
		if (band && day >= band.first && day <= band.last) return band.state;
	}
</script>

{#snippet nav(previous: boolean)}
	<button
		type="button"
		class="calendar-nav"
		class:previous
		aria-label={i18n.text(previous ? 'Previous month' : 'Next month')}
		disabled={disabled || (previous ? viewMonth <= minMonth : viewMonth >= latestView)}
		onclick={() => navigate(addMonths(viewMonth, previous ? -1 : 1))}
	></button>
{/snippet}

<div
	class="calendar {klass}"
	class:embedded
	class:wide={months === 2}
	class:invalid={isInvalid}
	bind:this={root}
>
	{#if !embedded || name || form || required}
		<input
			type="text"
			hidden
			{name}
			{form}
			{disabled}
			{required}
			{value}
			bind:this={formControl}
			use:syncFormReset={resetSelection}
			oninvalid={(event) => {
				event.preventDefault();
				validationShown = true;
				void focus();
			}}
		/>
	{/if}
	<div class="calendar-header">
		{@render nav(true)}
		<div class="calendar-title" aria-live="polite" aria-atomic="true">
			<button
				type="button"
				class="calendar-month-toggle"
				aria-label={`${i18n.text('Choose month and year')}: ${title}`}
				aria-expanded={choosingMonth}
				aria-controls={choosingMonth ? `${uid}-navigation` : undefined}
				{disabled}
				onclick={() => (choosingMonth = !choosingMonth)}
			>
				{title}
			</button>
		</div>
		{@render nav(false)}
	</div>

	{#if choosingMonth}
		<div class="calendar-jump" id={`${uid}-navigation`}>
			<select
				class="sl-control"
				aria-label={i18n.text('Month')}
				value={viewMonth.getUTCMonth()}
				{disabled}
				onchange={(event) =>
					navigate(utcDate(viewMonth.getUTCFullYear(), Number(event.currentTarget.value), 1))}
			>
				<!-- eslint-disable-next-line svelte/require-each-key -- Month options are fixed by position. -->
				{#each Array(12) as _, month}
					{@const date = utcDate(viewMonth.getUTCFullYear(), month, 1)}
					<option value={month} disabled={date < minMonth || date > maxMonth}>
						{monthNameFormatter.format(date)}
					</option>
				{/each}
			</select>
			<input
				class="sl-control"
				type="number"
				aria-label={i18n.text('Year')}
				value={viewMonth.getUTCFullYear()}
				{disabled}
				onchange={changeYear}
				onkeydown={(event) => {
					if (event.key === 'Enter') {
						event.preventDefault();
						changeYear(event);
					}
				}}
			/>
		</div>
	{/if}

	{#key viewKey}
		<!-- svelte-ignore a11y_no_static_element_interactions (Delegate events from native day buttons.) -->
		<div
			class="calendar-months"
			class:dual
			class:moving={movement !== 0}
			style:--calendar-direction={movement}
			onfocusin={(event) => {
				const day = eventDay(event);
				if (day) focusDay = day;
			}}
			onpointerover={(event) => {
				if (rangeStart && !rangeEnd) hoverDay = eventDay(event) ?? '';
			}}
			onpointerleave={() => (hoverDay = '')}
			onclick={(event) => {
				const day = eventDay(event);
				if (day) select(day);
			}}
			onkeydown={(event) => {
				const day = eventDay(event);
				if (day) onDayKey(event, day);
			}}
		>
			<!-- eslint-disable-next-line svelte/require-each-key -- The view is keyed above. Only the trailing month can appear or disappear. -->
			{#each viewMonths as month}
				{@const caption = monthFormatter.format(month)}
				<table
					role="grid"
					aria-label={caption}
					aria-multiselectable={rangeMode || undefined}
					aria-describedby={message ? hintId : undefined}
				>
					{#if dual}<caption>{caption}</caption>{/if}
					<thead>
						<tr>
							<!-- eslint-disable-next-line svelte/require-each-key -- Weekday headers are rendered by column position. -->
							{#each weekdays as weekday}
								<th scope="col" aria-label={weekday.long}>{weekday.short}</th>
							{/each}
						</tr>
					</thead>
					<tbody>
						<!-- eslint-disable-next-line svelte/require-each-key -- The month grid has six fixed rows. -->
						{#each rows(month) as row}
							<tr>
								<!-- eslint-disable-next-line svelte/require-each-key -- Each row has seven fixed columns. -->
								{#each row as cell}
									{#if cell}
										{@const day = cell.key}
										{@const isEndpoint = day === endpoint || day === rangeEnd}
										{@const state = rangeState(day)}
										{@const active = day === activeDay && !disabled}
										<td
											role="gridcell"
											aria-selected={isEndpoint || state === 'selected'}
											data-range={state}
										>
											<button
												type="button"
												class="calendar-day"
												class:endpoint={isEndpoint}
												tabindex={active ? 0 : -1}
												aria-label={cell.label}
												aria-current={day === today ? 'date' : undefined}
												aria-disabled={!canSelect(day, cell.date)}
												{disabled}
												data-date={day}
												data-autofocus={active ? '' : undefined}
											>
												{cell.number}
											</button>
										</td>
									{:else}
										<td aria-hidden="true"></td>
									{/if}
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			{/each}
		</div>
	{/key}
	{#if !embedded || message}
		<FieldMessage id={hintId} {message} invalid={isInvalid} />
	{/if}
</div>

<style lang="sass">
.calendar
	--day-size: 2rem
	--day-radius: .65rem
	box-sizing: border-box
	inline-size: 100%
	max-inline-size: 24rem
	min-inline-size: 0
	padding: clamp(.5rem, 2vw, 1rem)
	border: 1px solid var(--sl-border)
	border-radius: var(--border-radius)
	background: var(--sl-surface)
	color: var(--text-color)

	&.wide
		max-inline-size: 42rem

	&.embedded
		padding: 0
		border: 0
		background: transparent

	&.invalid
		border-color: var(--error-color)

	@media (pointer: coarse)
		--day-size: min(2.75rem, 11vw)

.calendar-header
	display: grid
	grid-template-columns: auto minmax(0, 1fr) auto
	align-items: center
	gap: .25rem
	margin-block-end: .5rem

.calendar-title
	display: grid
	justify-items: center
	min-inline-size: 0

.calendar-month-toggle, .calendar-nav, .calendar-day
	display: inline-flex
	align-items: center
	justify-content: center
	border: none
	border-radius: var(--day-radius)
	background: transparent
	color: inherit
	font: inherit
	cursor: pointer
	touch-action: manipulation
	transition: background-color var(--sl-duration), color var(--sl-duration), opacity var(--sl-duration)

	&:hover:not(:disabled, [aria-disabled="true"])
		background-color: var(--accent-soft)

	&:active:not(:disabled, [aria-disabled="true"])
		background-color: var(--sl-pressed)

	&:focus-visible
		outline: var(--sl-focus-ring)
		outline-offset: -2px

.calendar-month-toggle:disabled, .calendar-nav:disabled, .calendar-day[aria-disabled="true"]
	color: var(--sl-muted)
	opacity: .56
	cursor: not-allowed

.calendar-nav, .calendar-month-toggle
	min-block-size: var(--day-size)

	&::after
		flex: none
		inline-size: .375em
		block-size: .375em
		border-block-start: 1.5px solid
		border-right: 1.5px solid
		content: ''

.calendar-nav
	inline-size: var(--day-size)
	padding: 0

	&::after
		rotate: 45deg

	&.previous::after, &:dir(rtl)::after
		rotate: 225deg

	&.previous:dir(rtl)::after
		rotate: 45deg

.calendar-month-toggle
	gap: .25rem
	min-inline-size: 0
	max-inline-size: 100%
	padding-inline: .25rem
	font-size: .9375em
	font-weight: 650
	text-align: center
	overflow-wrap: anywhere

	&::after
		color: var(--sl-muted)
		rotate: 135deg

	&[aria-expanded="true"]::after
		rotate: 315deg

.calendar-jump
	display: grid
	grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr)
	gap: .375rem
	margin-block-end: .5rem

	select, input
		--input-border-radius: var(--day-radius)
		min-inline-size: 0
		min-block-size: var(--day-size)
		padding: .25rem .5rem
		font-size: .875em

.calendar-months
	display: grid
	grid-template-columns: minmax(0, 1fr)

	&.dual
		grid-template-columns: repeat(2, minmax(0, 1fr))
		gap: clamp(.625rem, 2vw, 1.25rem)

	&:dir(rtl)
		--calendar-flow: -1

	@media (prefers-reduced-motion: no-preference)
		&.moving
			animation: calendar-month-in calc(var(--sl-duration) * 1.5) var(--sl-ease) both

@keyframes calendar-month-in
	from
		opacity: .35
		translate: calc(var(--calendar-direction) * var(--calendar-flow, 1) * .75rem)

table
	inline-size: 100%
	table-layout: fixed
	border-collapse: collapse
	font-variant-numeric: tabular-nums

caption
	margin-block: .125rem .375rem
	color: var(--sl-muted)
	font-size: .8125em
	font-weight: 650
	overflow-wrap: anywhere

th
	padding: .25rem .125rem .375rem
	color: var(--sl-muted)
	font-size: .6875em
	font-weight: 650
	overflow-wrap: anywhere

td
	position: relative
	block-size: calc(var(--day-size) + .125rem)
	padding: 0
	text-align: center
	font-size: .8125em


	&[data-range]::before
		position: absolute
		inset: .0625rem 0
		background: var(--accent-soft)
		content: ''

	&[data-range="preview"]
		&::before
			background: none
			border-block: 1px dashed var(--sl-border)

	@media (prefers-reduced-motion: no-preference)
		&[data-range="selected"]::before
			animation: calendar-range-in calc(var(--sl-duration) * 1.4) var(--sl-ease) both

	@media (forced-colors: active)
		&[data-range]::before
			border-block: 1px solid Highlight

		&[data-range="preview"]::before
			border-block-style: dashed

td[data-range]:first-child, td:not([data-range]) + td[data-range]
	&::before
		border-start-start-radius: var(--day-radius)
		border-end-start-radius: var(--day-radius)

	&[data-range="preview"]::before
		border-inline-start: 1px dashed var(--sl-border)

	@media (forced-colors: active)
		&::before
			border-inline-start: 1px solid Highlight

td[data-range]:not(:has(+ td[data-range]))
	&::before
		border-start-end-radius: var(--day-radius)
		border-end-end-radius: var(--day-radius)

	&[data-range="preview"]::before
		border-inline-end: 1px dashed var(--sl-border)

	@media (forced-colors: active)
		&::before
			border-inline-end: 1px solid Highlight

@keyframes calendar-range-in
	from
		opacity: .25

.calendar-day
	position: relative
	box-sizing: border-box
	inline-size: 100%
	block-size: var(--day-size)
	padding: 0

	&[aria-current="date"]
		font-weight: 750
		text-decoration: underline
		text-underline-offset: .2em

	&[aria-disabled="true"]
		text-decoration: line-through

	&.endpoint
		background: var(--accent-strong)
		color: var(--accent-contrast)
		font-weight: 700

		&:hover:not([aria-disabled="true"])
			background: color-mix(in srgb, var(--accent-strong) 91%, black)

		&:active:not([aria-disabled="true"])
			background-color: color-mix(in srgb, var(--accent-strong) 85%, black)

		&:focus-visible
			outline-color: currentColor

		@media (prefers-reduced-motion: no-preference)
			animation: calendar-day-in calc(var(--sl-duration) * 1.65) var(--sl-spring) both

	@media (forced-colors: active)
		&.endpoint
			forced-color-adjust: none
			background: Highlight
			color: HighlightText

@keyframes calendar-day-in
	from
		scale: .82
</style>

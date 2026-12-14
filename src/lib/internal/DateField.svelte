<script lang="ts">
	import './input.css';
	import './picker-actions.css';
	import { untrack, type Snippet } from 'svelte';
	import Popover from '../components/Popover.svelte';
	import FieldMessage from './FieldMessage.svelte';
	import PickerTrigger from './PickerTrigger.svelte';
	import { syncFormReset, syncValueDefault } from './form-reset.ts';
	import {
		dateAllowed,
		dateFormatter,
		dateRangeIssue,
		stepDate,
		type RangeConstraints
	} from './date-values.ts';
	import { getLocale } from './locale.ts';
	import { handleSegmentKey } from './segmented-input.ts';

	interface Props {
		id?: string;
		label: string;
		startLabel?: string;
		endLabel?: string;
		start?: string;
		end?: string;
		defaultStart: string;
		defaultEnd?: string;
		startName?: string;
		endName?: string;
		form?: string;
		rangeConstraints?: RangeConstraints;
		locale: string;
		min?: string;
		max?: string;
		disabledDate?: (value: string) => boolean;
		disabled?: boolean;
		readonly?: boolean;
		required?: boolean;
		invalid?: boolean;
		hint?: string;
		placeholder?: string;
		class?: string;
		'aria-describedby'?: string;
		open?: boolean;
		onchange?: (start: string, end: string) => void;
		children: Snippet;
	}

	const i18n = getLocale();
	const uid = $props.id();
	const hintId = `${uid}-hint`;
	let {
		id = uid,
		label,
		startLabel = i18n.text('Start date'),
		endLabel = i18n.text('End date'),
		start = $bindable(''),
		end = $bindable(''),
		defaultStart,
		defaultEnd = '',
		startName,
		endName,
		form,
		rangeConstraints,
		locale,
		min,
		max,
		disabledDate,
		disabled = false,
		readonly = false,
		required = false,
		invalid = false,
		hint = '',
		placeholder = undefined,
		class: klass = '',
		'aria-describedby': describedBy,
		open = $bindable(false),
		onchange,
		children
	}: Props = $props();

	type Side = 'start' | 'end';
	const dates = $derived(dateFormatter(locale));
	const range = $derived(rangeConstraints !== undefined);
	const sides = $derived<Side[]>(range ? ['start', 'end'] : ['start']);
	const values = $derived({ start, end });
	const seen = untrack(() => ({ start, end }));
	const entries = $state<Record<Side, { text: string; touched: boolean; node?: HTMLInputElement }>>(
		untrack(() => ({
			start: { text: dates.display(start), touched: false },
			end: { text: dates.display(end), touched: false }
		}))
	);
	let seenLocale = untrack(() => locale);
	const needed = $derived({
		start: required || (range && Boolean(entries.end.text.trim())),
		end: required || Boolean(entries.start.text.trim())
	});
	const startMessage = $derived(dateMessage('start'));
	const endDateMessage = $derived(range ? dateMessage('end') : '');
	const rangeError = $derived(
		range && !disabled && !readonly && !startMessage && !endDateMessage && start && end
			? rangeMessage()
			: ''
	);
	const messages = $derived({ start: startMessage, end: endDateMessage || rangeError });
	const shownError = $derived(
		(entries.start.touched && (messages.start || rangeError)) ||
			(entries.end.touched && messages.end)
	);
	const message = $derived(shownError || hint);
	const isInvalid = $derived(invalid || Boolean(shownError));
	const description = $derived(
		[describedBy, message && hintId].filter(Boolean).join(' ') || undefined
	);
	const datePlaceholder = $derived(placeholder ?? dates.placeholder);
	const popupLabel = $derived(i18n.text(range ? 'Choose date range' : 'Choose date'));

	$effect.pre(() => {
		for (const side of sides) {
			if (values[side] !== seen[side] || locale !== seenLocale) refresh(side);
		}
		seenLocale = locale;
	});

	$effect(() => {
		if (disabled || readonly) open = false;
	});

	$effect(syncValidity);

	function dateMessage(side: Side) {
		if (disabled || readonly) return '';
		if (invalid) return hint || i18n.text('Enter a valid date.');
		const text = entries[side].text.trim();
		const value = values[side];
		if (!text && !needed[side]) return '';
		if (!value) return text ? i18n.text('Enter a valid date.') : i18n.text('Enter a date.');
		if (!dateAllowed(value, min, max, disabledDate)) return i18n.text('This date is unavailable.');
		return '';
	}

	function syncValidity() {
		for (const side of sides) entries[side].node?.setCustomValidity(messages[side]);
	}

	function rangeMessage() {
		const constraints = rangeConstraints!;
		switch (dateRangeIssue(start, end, constraints)) {
			case 'order':
				return i18n.text('End date must be on or after the start date.');
			case 'short':
				return i18n.text('Choose at least {days} days.', { days: constraints.minDays! });
			case 'long':
				return i18n.text('Choose no more than {days} days.', { days: constraints.maxDays! });
			case 'unavailable':
				return i18n.text('This range includes an unavailable date.');
			default:
				return '';
		}
	}

	function refresh(side: Side) {
		const value = (seen[side] = values[side]);
		entries[side].text = dates.display(value);
		entries[side].touched = false;
	}

	export function setDates(nextStart: string, nextEnd = '', notify = true) {
		const changed = start !== nextStart || end !== nextEnd;
		start = nextStart;
		end = nextEnd;
		for (const side of sides) refresh(side);
		syncValidity();
		if (notify && changed) onchange?.(start, end);
	}

	function input(side: Side, text: string) {
		const next = dates.parse(text) ?? '';
		const changed = values[side] !== next;
		entries[side].text = text;
		seen[side] = next;
		if (side === 'start') start = next;
		else end = next;
		syncValidity();
		if (changed) onchange?.(start, end);
	}

	function finishInput(side: Side) {
		const entry = entries[side];
		entry.touched = true;
		if (values[side] || !entry.text.trim()) entry.text = dates.display(values[side]);
	}

	function resetDates() {
		// Reset both endpoints together, including fields associated with an external form.
		setDates(defaultStart, defaultEnd, false);
		open = false;
	}

	function inputKeys(
		event: KeyboardEvent & { currentTarget: HTMLInputElement },
		side: Side,
		toggle: () => void
	) {
		if (readonly || disabled || event.isComposing || event.ctrlKey || event.metaKey) return;
		const text = event.currentTarget.value;
		if (
			event.key.startsWith('Arrow') &&
			handleSegmentKey(
				event,
				dates.segments(text),
				(part, amount) => {
					const current = dates.parse(text);
					const next = current && stepDate(current, part, amount);
					if (!next) return;
					const display = dates.display(next);
					input(side, display);
					return display;
				},
				dates.segments
			)
		) {
			return;
		}
		if (
			(event.key === 'ArrowDown' && !open && !event.shiftKey && (event.altKey || !text)) ||
			(event.key === 'Escape' && open)
		) {
			event.preventDefault();
			toggle();
		}
	}
</script>

<div class="sl-field {klass}" class:disabled class:invalid={isInvalid}>
	{#each sides as side (side)}
		{@const name = side === 'start' ? startName : endName}
		{#if name}<input type="hidden" {name} {form} {disabled} value={values[side]} />{/if}
	{/each}
	<Popover bind:open label={popupLabel} sheet>
		{#snippet trigger({ toggle, open, id: popupId })}
			<div
				class="sl-control sl-input sl-picker date-control"
				class:range
				role={range ? 'group' : undefined}
				aria-label={range ? label : undefined}
			>
				{#each sides as side (side)}
					{@const first = side === 'start'}
					{@const inputId = first ? id : `${id}-end`}
					<label class="sl-field-label" for={inputId} style:grid-area={`${side}-label`}>
						{first ? (range ? startLabel : label) : endLabel}
					</label>
					<input
						id={inputId}
						class="date-value"
						style:grid-area={`${side}-value`}
						type="text"
						dir="ltr"
						{form}
						{disabled}
						{readonly}
						required={needed[side]}
						autocomplete="off"
						spellcheck={false}
						placeholder={datePlaceholder}
						aria-invalid={invalid ||
							Boolean(entries[side].touched && messages[side]) ||
							(!first && Boolean(entries.start.touched && rangeError))}
						aria-describedby={description}
						value={entries[side].text}
						bind:this={entries[side].node}
						use:syncValueDefault={dates.display(first ? defaultStart : defaultEnd)}
						use:syncFormReset={resetDates}
						oninput={(event) => input(side, event.currentTarget.value)}
						onblur={() => finishInput(side)}
						oninvalid={() => (entries[side].touched = true)}
						onkeydown={(event) => inputKeys(event, side, toggle)}
					/>
				{/each}
				<PickerTrigger
					calendar
					label={popupLabel}
					expanded={open}
					controls={popupId}
					disabled={disabled || readonly}
					{toggle}
				/>
			</div>
		{/snippet}
		<div class="date-popover" class:range>
			{@render children()}
		</div>
	</Popover>
	<FieldMessage id={hintId} {message} invalid={isInvalid} />
</div>

<style lang="sass">
.sl-field
	container-type: inline-size

.date-control.sl-input
	display: grid
	grid-template-columns: minmax(0, 1fr) max-content
	grid-template-areas: 'start-label start-label' 'start-value trigger'
	gap: var(--input-label-gap, .125rem) var(--input-horizontal-spacing)
	padding: var(--input-vertical-spacing) var(--input-horizontal-spacing)
	padding-inline-end: calc(var(--input-horizontal-spacing) / 2)

	&.range
		grid-template-columns: repeat(2, minmax(0, 1fr)) max-content
		grid-template-areas: 'start-label end-label end-label' 'start-value end-value trigger'

		@container (max-width: 17rem)
			grid-template-columns: minmax(0, 1fr) max-content
			grid-template-areas: 'start-label start-label' 'start-value trigger' 'end-label end-label' 'end-value end-value'

	.sl-field-label
		align-self: end
		margin: 0
		line-height: 1.25
		cursor: text

	.date-value
		inline-size: 100%
		font-variant-numeric: tabular-nums

	&:dir(rtl) .date-value
		text-align: right

	:global(.picker-trigger)
		grid-area: trigger

.date-popover
	box-sizing: border-box
	inline-size: min(20rem, calc(100dvw - 3rem))
	max-inline-size: 100%
	margin-inline: auto

	&.range
		inline-size: min(38rem, calc(100dvw - 3rem))
</style>

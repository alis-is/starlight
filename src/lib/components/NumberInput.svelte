<script lang="ts">
	import '../internal/input.css';
	import '../internal/autofill.css';
	import '../internal/input-rows.css';
	import { untrack } from 'svelte';
	import type { AriaAttributes } from 'svelte/elements';
	import FieldMessage from '../internal/FieldMessage.svelte';
	import { syncFormattedValue } from '../internal/form-reset.ts';
	import { getLocale } from '../internal/locale.ts';
	import { decimalPlaces, numberEditor } from '../internal/number-field.ts';
	import { validate } from '../internal/util.ts';
	import type { ValidationRules } from '../types.ts';

	interface Props {
		id?: string;
		value?: number | null;
		defaultValue?: number | null;
		label?: string;
		name?: string;
		form?: string;
		min?: number;
		max?: number;
		step?: number;
		/** Number of decimal places to show and retain. */
		precision?: number;
		locale?: string;
		/** ISO 4217 currency code, for example EUR. */
		currency?: string;
		controls?: boolean;
		disabled?: boolean;
		readonly?: boolean;
		required?: boolean;
		invalid?: boolean;
		hint?: string;
		rules?: ValidationRules<number | null>;
		placeholder?: string;
		class?: string;
		'aria-label'?: string;
		'aria-describedby'?: string;
		'aria-invalid'?: AriaAttributes['aria-invalid'];
	}

	const uid = $props.id();
	const i18n = getLocale();
	let {
		id = uid,
		defaultValue = null,
		value = $bindable(defaultValue),
		label = '',
		name,
		form,
		min,
		max,
		step = 1,
		precision,
		locale = i18n.locale,
		currency,
		controls = true,
		disabled,
		readonly,
		required,
		invalid = false,
		hint = '',
		rules = [],
		placeholder,
		class: klass = '',
		'aria-label': ariaLabel,
		'aria-describedby': describedBy,
		'aria-invalid': ariaInvalid
	}: Props = $props();

	const format = $derived(numberEditor(locale, precision, currency));
	const initialText = untrack(() => displayValue(format.normalize(value)));
	const fieldValue = $derived(format.normalize(value));
	const resetText = $derived(displayValue(format.normalize(defaultValue)));
	const hintId = `${uid}-hint`;
	let input = $state<HTMLInputElement>();
	let focused = $state(false);
	let draft = $state<string>();
	let draftValue = $state<number | null>(null);
	let attempted = $state(false);
	let composing = $state(false);
	const usingDraft = $derived(draft !== undefined && Object.is(draftValue, fieldValue));
	const hasInvalidDraft = $derived(usingDraft && Boolean(draft) && fieldValue === null);
	const display = $derived(
		usingDraft && (focused || hasInvalidDraft) ? draft : displayValue(fieldValue, focused)
	);
	const error = $derived.by(() => {
		if (invalid) return hint || i18n.text('Enter a valid number.');
		if (hasInvalidDraft) return i18n.text('Enter a number.');
		if (required && attempted && fieldValue === null) return i18n.text('Enter a number.');
		if (
			fieldValue !== null &&
			((min !== undefined && fieldValue < min) || (max !== undefined && fieldValue > max))
		) {
			return i18n.text('Enter a value within the allowed range.');
		}
		const result = validate(fieldValue, rules);
		return result === true ? '' : result;
	});
	const canStep = $derived(
		!disabled && !readonly && !composing && Number.isFinite(step) && step > 0
	);
	const isInvalid = $derived(Boolean(error) || ariaInvalid === true || ariaInvalid === 'true');
	const description = $derived(
		[describedBy, (error || hint) && hintId].filter(Boolean).join(' ') || undefined
	);

	$effect(() => {
		input?.setCustomValidity(error);
	});

	$effect(() => {
		if (!usingDraft) draft = undefined;
	});

	function displayValue(current: number | null, editing = false) {
		return current === null ? '' : (editing ? format.editor : format.formatter).format(current);
	}

	function readNumber(control: HTMLInputElement) {
		if (composing || control.value === (display ?? '')) return;
		draft = control.value;
		value = draftValue = format.parse(draft);
		const text = display ?? '';
		if (control.value !== text) control.value = text;
		control.setCustomValidity(error);
	}

	function finishComposition(event: Event & { currentTarget: HTMLInputElement }) {
		composing = false;
		readNumber(event.currentTarget);
	}

	function updateValue(next: number | null) {
		draft = undefined;
		value = next;
	}

	function stepBy(direction: -1 | 1) {
		if (!canStep) return;
		if (input) readNumber(input);
		const base = fieldValue ?? 0;
		const places = Math.min(20, Math.max(decimalPlaces(base), decimalPlaces(step)));
		const next = Number((base + direction * step).toFixed(places));
		const bounded = format.normalize(Math.max(min ?? -Infinity, Math.min(max ?? Infinity, next)));
		if (bounded !== null && bounded >= (min ?? -Infinity) && bounded <= (max ?? Infinity)) {
			updateValue(bounded);
		}
	}

	function handleKey(event: KeyboardEvent) {
		if (!canStep || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
		if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
			event.preventDefault();
			stepBy(event.key === 'ArrowUp' ? 1 : -1);
		}
	}

	function focus(event: FocusEvent & { currentTarget: HTMLInputElement }) {
		const control = event.currentTarget;
		const hasLiveValue = control.value !== (display ?? '');
		focused = true;
		if (hasLiveValue) {
			readNumber(control);
			return;
		}
		const text = display ?? '';
		if (control.value !== text) {
			control.value = text;
			// Formatting changes the string length. Select the editable value as one unit.
			control.select();
		}
	}

	function blur(event: FocusEvent & { currentTarget: HTMLInputElement }) {
		finishComposition(event);
		focused = false;
		if (!hasInvalidDraft) draft = undefined;
	}

	function reset(control: HTMLInputElement) {
		attempted = false;
		composing = false;
		updateValue(format.normalize(defaultValue));
		control.value = display ?? '';
	}
</script>

<div class="sl-field {klass}" class:disabled class:invalid={isInvalid}>
	<div class="sl-control sl-input sl-input-rows number-control">
		<label for={id} class="sl-field-content">
			{#if label}<span class="sl-field-label">{label}</span>{/if}
			<input
				bind:this={input}
				{id}
				{form}
				lang={locale}
				type="text"
				inputmode="decimal"
				role="spinbutton"
				defaultValue={initialText}
				use:syncFormattedValue={{
					value: composing ? undefined : display,
					get defaultValue() {
						return resetText;
					},
					read: readNumber,
					reset
				}}
				{disabled}
				{readonly}
				{required}
				{placeholder}
				aria-label={ariaLabel || (!label ? i18n.text('Number') : undefined)}
				aria-describedby={description}
				aria-invalid={isInvalid || (ariaInvalid ?? false)}
				aria-valuemin={min}
				aria-valuemax={max}
				aria-valuenow={fieldValue ?? undefined}
				aria-valuetext={fieldValue === null ? undefined : displayValue(fieldValue)}
				oninput={(event) => {
					if (!(event instanceof InputEvent && event.isComposing)) readNumber(event.currentTarget);
				}}
				oncompositionstart={() => (composing = true)}
				oncompositionend={finishComposition}
				onfocus={focus}
				onblur={blur}
				oninvalid={() => (attempted = true)}
				onkeydown={handleKey}
			/>
		</label>
		{#if controls}
			{#snippet button(direction: -1 | 1)}
				<button
					type="button"
					disabled={!canStep ||
						(fieldValue !== null &&
							(direction < 0
								? min !== undefined && fieldValue <= min
								: max !== undefined && fieldValue >= max))}
					aria-label={i18n.text(direction > 0 ? 'Increase value' : 'Decrease value')}
					aria-controls={id}
					onpointerdown={(event) => {
						if (event.button === 0 && input?.matches(':focus')) event.preventDefault();
					}}
					onclick={() => stepBy(direction)}
				>
					<svg aria-hidden="true" viewBox="0 0 20 20">
						<path d={direction > 0 ? 'M4 10h12M10 4v12' : 'M4 10h12'} />
					</svg>
				</button>
			{/snippet}
			{@render button(-1)}
			{@render button(1)}
		{/if}
	</div>
	{#if name}<input type="hidden" {name} {form} value={fieldValue ?? ''} {disabled} />{/if}
	<FieldMessage id={hintId} message={error || hint} invalid={Boolean(error)} />
</div>

<style lang="sass">
.number-control
	min-block-size: var(--sl-control-height, 2.75rem)
	font-variant-numeric: tabular-nums

	input
		block-size: 1lh

	button:disabled
		opacity: var(--sl-disabled-opacity)
		cursor: default
</style>

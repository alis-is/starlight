<script lang="ts">
	import '../internal/autofill.css';
	import { untrack } from 'svelte';
	import type { AriaAttributes } from 'svelte/elements';
	import FieldMessage from '../internal/FieldMessage.svelte';
	import { syncFormattedValue } from '../internal/form-reset.ts';
	import { numberFormat } from '../internal/intl.ts';
	import { digitParser, getLocale } from '../internal/locale.ts';
	import { validate } from '../internal/util.ts';
	import type { ValidationRules } from '../types.ts';

	interface Props {
		id?: string;
		value?: string;
		defaultValue?: string;
		length?: number;
		name?: string;
		form?: string;
		label?: string;
		locale?: string;
		invalid?: boolean;
		disabled?: boolean;
		readonly?: boolean;
		required?: boolean;
		hint?: string;
		rules?: ValidationRules<string>;
		class?: string;
		'aria-label'?: string;
		'aria-describedby'?: string;
		'aria-invalid'?: AriaAttributes['aria-invalid'];
	}

	const uid = $props.id();
	const i18n = getLocale();
	let {
		id = uid,
		defaultValue = '',
		value = $bindable(defaultValue),
		length = 6,
		name,
		form,
		label = '',
		locale = i18n.locale,
		invalid = false,
		disabled = false,
		readonly = false,
		required = false,
		hint = '',
		rules = [],
		class: klass = '',
		'aria-label': ariaLabel,
		'aria-describedby': describedBy,
		'aria-invalid': ariaInvalid
	}: Props = $props();

	const count = $derived(Number.isFinite(length) ? Math.max(1, Math.trunc(length)) : 6);
	const parseDigits = $derived(digitParser(numberFormat(locale, { useGrouping: false })));
	const code = $derived(numeric(value).slice(0, count));
	const resetCode = $derived(numeric(defaultValue).slice(0, count));
	const initialCode = untrack(() => code);
	const hintId = `${uid}-hint`;
	let input = $state<HTMLInputElement>();
	let start = $state(0);
	let end = $state(0);
	let attempted = $state(false);
	let composing = $state(false);
	const incomplete = $derived(code.length !== count && (required || code !== ''));
	const customError = $derived.by(() => {
		if (invalid) return hint || i18n.text('Enter a valid code.');
		const result = validate(code, rules);
		return result === true ? '' : result;
	});
	const error = $derived(
		customError || (attempted && incomplete ? i18n.text('Enter the complete code.') : '')
	);
	const isInvalid = $derived(Boolean(error) || ariaInvalid === true || ariaInvalid === 'true');
	const description = $derived(
		[describedBy, (error || hint) && hintId].filter(Boolean).join(' ') || undefined
	);

	$effect(() => {
		input?.setCustomValidity(customError);
	});

	function numeric(text: string) {
		return parseDigits(text.normalize('NFKC')).replace(/[^0-9]/g, '');
	}

	function trackSelection() {
		if (!input) return;
		start = input.selectionStart ?? code.length;
		end = input.selectionEnd ?? start;
	}

	function replace(control: HTMLInputElement, next: string, position: number) {
		value = next.slice(0, count);
		control.value = value;
		control.setSelectionRange(position, position);
		control.setCustomValidity(customError);
		trackSelection();
	}

	function readCode(control: HTMLInputElement) {
		if (composing) return;
		if (control.value === code) {
			trackSelection();
			return;
		}
		const position = numeric(control.value.slice(0, control.selectionStart ?? undefined)).length;
		const next = numeric(control.value).slice(0, count);
		if (control.value !== next) replace(control, next, position);
		else {
			value = next;
			control.setCustomValidity(customError);
			trackSelection();
		}
	}

	function finishComposition(event: Event & { currentTarget: HTMLInputElement }) {
		if (!composing) return;
		composing = false;
		readCode(event.currentTarget);
	}

	function insert(
		control: HTMLInputElement,
		next: string,
		position: number,
		inputType: string,
		data: string
	) {
		replace(control, next, position);
		control.dispatchEvent(
			new InputEvent('input', { bubbles: true, composed: true, inputType, data })
		);
	}

	// Enforce the length in readCode. WebKit truncates beforeinput.data at maxlength,
	// which prevents overwriting an occupied slot in a complete code.
	function prepareInsertion(event: InputEvent) {
		if (
			!input ||
			readonly ||
			disabled ||
			composing ||
			event.isComposing ||
			event.inputType !== 'insertText' ||
			!event.cancelable ||
			!event.data
		) {
			return;
		}
		const replacement = numeric(event.data);
		if (!replacement) {
			event.preventDefault();
			return;
		}
		const at = input.selectionStart ?? code.length;
		const until = input.selectionEnd ?? at;
		if (at === until && at < code.length) {
			event.preventDefault();
			insert(
				input,
				code.slice(0, at) + replacement + code.slice(at + replacement.length),
				at + replacement.length,
				event.inputType,
				event.data
			);
		}
	}

	function paste(event: ClipboardEvent) {
		if (!input || readonly || disabled || composing) return;
		const text = event.clipboardData?.getData('text');
		if (text == null) return;
		event.preventDefault();
		const pasted = numeric(text);
		if (!pasted) return;
		if (pasted.length >= count) {
			insert(input, pasted, count, 'insertFromPaste', text);
			return;
		}
		const from = input.selectionStart ?? code.length;
		const to = Math.max(input.selectionEnd ?? from, from + pasted.length);
		insert(
			input,
			code.slice(0, from) + pasted + code.slice(to),
			from + pasted.length,
			'insertFromPaste',
			text
		);
	}

	function positionCaret(event: MouseEvent) {
		if (!input || composing || event.detail !== 1 || event.shiftKey) return;
		const bounds = input.getBoundingClientRect();
		const position = Math.floor(((event.clientX - bounds.left) / bounds.width) * count);
		const caret = Math.min(code.length, Math.max(0, position));
		input.setSelectionRange(caret, caret);
		trackSelection();
	}

	function reset(control: HTMLInputElement) {
		attempted = false;
		composing = false;
		value = resetCode;
		control.value = resetCode;
		trackSelection();
	}
</script>

<div class="sl-field {klass}" class:disabled class:invalid={isInvalid}>
	<label for={id} class="sl-control sl-field-content pin-control">
		{#if label}<span class="sl-field-label">{label}</span>{/if}
		<span class="pin-entry" class:composing dir="ltr" style:--slots={count}>
			<input
				bind:this={input}
				{id}
				{name}
				{form}
				lang={locale}
				type="text"
				inputmode="numeric"
				autocomplete="one-time-code"
				spellcheck={false}
				pattern={`[0-9]{${count}}`}
				{required}
				{disabled}
				{readonly}
				defaultValue={initialCode}
				use:syncFormattedValue={{
					value: composing ? undefined : code,
					get defaultValue() {
						return resetCode;
					},
					read: readCode,
					reset
				}}
				aria-label={ariaLabel || (!label ? i18n.text('Verification code') : undefined)}
				aria-invalid={isInvalid || (ariaInvalid ?? false)}
				aria-describedby={description}
				onbeforeinput={prepareInsertion}
				oninput={(event) => {
					if (!(event instanceof InputEvent && event.isComposing)) readCode(event.currentTarget);
				}}
				oncompositionstart={() => (composing = true)}
				oncompositionend={finishComposition}
				onblur={finishComposition}
				onpaste={paste}
				onfocus={trackSelection}
				onselect={trackSelection}
				onkeyup={trackSelection}
				onclick={positionCaret}
				oninvalid={() => (attempted = true)}
			/>
			<span class="pin-cells" aria-hidden="true">
				{#each { length: count } as _, index (index)}
					<span
						class="pin-cell"
						class:empty={!code[index]}
						class:active={start === end && index === Math.min(start, count - 1)}
						class:selected={index >= start && index < end}
					>
						{code[index] || '·'}
					</span>
				{/each}
			</span>
		</span>
	</label>
	<FieldMessage id={hintId} message={error || hint} invalid={Boolean(error)} />
</div>

<style lang="sass">
.pin-control
	min-block-size: var(--sl-control-height, 2.75rem)
	cursor: text

.pin-entry
	position: relative
	display: grid

	input
		position: absolute
		inset: 0
		box-sizing: border-box
		inline-size: 100%
		block-size: 100%
		min-width: 0
		padding: 0
		border: 0
		outline: none
		background: transparent
		font: inherit
		color: transparent
		caret-color: transparent
		-webkit-text-fill-color: transparent

		&::selection
			color: transparent
			background: transparent

		&:autofill, &:-webkit-autofill
			box-shadow: 0 0 0 2lh var(--input-background-color) inset

.pin-entry.composing
	input
		color: var(--input-text-color, var(--text-color))
		caret-color: currentColor
		-webkit-text-fill-color: currentColor

		&::selection
			color: HighlightText
			background: Highlight

	.pin-cells
		visibility: hidden

.pin-cells
	position: relative
	display: grid
	grid-template-columns: repeat(var(--slots), minmax(0, 1fr))
	pointer-events: none
	font-weight: 600
	font-variant-numeric: tabular-nums
	text-align: center

.pin-cell
	position: relative
	border-inline-end: 1px solid var(--input-border-color, var(--frost-border-color))
	transition: background-color var(--sl-duration) var(--sl-ease), color var(--sl-duration)

	&:last-child
		border-inline-end-color: transparent

	&.empty
		color: var(--hint-color)

.pin-entry:focus-within
	.pin-cell.selected
		color: var(--input-text-color, var(--text-color))
		background: var(--accent-soft)

	.pin-cell.active::after
		content: ''
		position: absolute
		inset-inline: 25%
		inset-block-end: 0
		block-size: 2px
		border-radius: 999px
		background: var(--input-focus-color, var(--accent))

@media (forced-colors: active)
	.pin-entry input
		forced-color-adjust: none

	.pin-entry.composing input
		color: CanvasText

	.pin-entry:focus-within
		.pin-cell.active::after
			forced-color-adjust: none
			background: Highlight

		.pin-cell.selected
			forced-color-adjust: none
			background: Highlight
			color: HighlightText
</style>

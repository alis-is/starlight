<script lang="ts">
	import '../internal/input.css';
	import '../internal/autofill.css';
	import '../internal/input-rows.css';
	import { onDestroy, tick, untrack, type Snippet } from 'svelte';
	import TextFieldMessage from '../internal/TextFieldMessage.svelte';
	import SuccessMark from '../internal/SuccessMark.svelte';
	import { observeNativeValue, syncValueDefault } from '../internal/form-reset.ts';
	import { getLocale } from '../internal/locale.ts';
	import { validate } from '../internal/util.ts';
	import type { ValidationRules } from '../types.ts';

	interface PasswordStrengthResult {
		score: 1 | 2 | 3 | 4;
		label: string;
	}

	interface Props {
		id?: string;
		value?: number | string;
		defaultValue?: number | string;
		name?: string;
		form?: string;
		label?: string;
		invalid?: boolean;
		disabled?: boolean;
		hint?: string;
		type?:
			| 'text'
			| 'number'
			| 'password'
			| 'email'
			| 'url'
			| 'tel'
			| 'search'
			| 'date'
			| 'time'
			| 'month'
			| 'week'
			| 'datetime-local';
		rules?: ValidationRules<any>;
		noLabel?: boolean;
		/** @deprecated Use noLabel. */
		no_label?: boolean;
		leading?: Snippet;
		/** Fixed text displayed before the input value. */
		prefix?: string;
		/** Fixed text displayed after the input value. */
		suffix?: string;
		clearable?: boolean;
		success?: boolean;
		/** Show the password visibility button. Defaults to true for password inputs. */
		passwordToggle?: boolean;
		/** Show a length and variety estimate, or supply a password scorer. */
		passwordStrength?: boolean | ((password: string) => PasswordStrengthResult);
		/** Show the current character count for text-like inputs. */
		characterCount?: boolean;
		[key: string]: any;
	}

	const uid = $props.id();
	const i18n = getLocale();
	let {
		id = uid,
		defaultValue = '',
		value = $bindable(defaultValue),
		label = '',
		invalid = false,
		disabled,
		hint = '',
		type = 'text',
		rules = [],
		no_label,
		noLabel,
		leading,
		prefix,
		suffix,
		clearable,
		success,
		passwordToggle = true,
		passwordStrength,
		characterCount,
		'aria-describedby': describedBy,
		'aria-invalid': ariaInvalid,
		...rest
	}: Props = $props();

	const initialValue = untrack(() => value ?? '');
	const hideLabel = $derived(noLabel ?? no_label);
	const result = $derived(validate(value, rules));
	const hasError = $derived(invalid || result !== true);
	const isInvalid = $derived(hasError || ariaInvalid === true || ariaInvalid === 'true');
	const message = $derived(invalid || result === true ? hint : result);
	const canClear = $derived(!disabled && !rest.readonly && value != null && value !== '');
	const canTogglePassword = $derived(type === 'password' && passwordToggle);
	const textValue = $derived(String(value ?? '').replace(/[\r\n]/g, ''));
	const count = $derived(
		characterCount && ['text', 'password', 'email', 'url', 'tel', 'search'].includes(type)
			? textValue.length
			: undefined
	);
	const strength = $derived.by(() => {
		if (type !== 'password' || !passwordStrength || !textValue) return;
		return typeof passwordStrength === 'function'
			? passwordStrength(textValue)
			: estimatePasswordStrength(textValue);
	});
	const hintId = `${uid}-hint`;
	const countId = `${uid}-count`;
	const prefixId = `${uid}-prefix`;
	const suffixId = `${uid}-suffix`;
	const strengthId = `${uid}-strength`;
	const description = $derived(
		[
			describedBy,
			prefix && prefixId,
			suffix && suffixId,
			message && hintId,
			count !== undefined && countId,
			strength && strengthId
		]
			.filter(Boolean)
			.join(' ') || undefined
	);

	let passwordRevealed = $state(false);
	let inputElement: HTMLInputElement;
	let repeat: ReturnType<typeof setTimeout>;

	function readValue(input: HTMLInputElement) {
		if (input.type !== 'number') return input.value;
		// Match Svelte's number input binding for an empty value.
		return (input.value === '' ? null : input.valueAsNumber) as number;
	}

	function readChangedValue(input: HTMLInputElement) {
		if (input.value !== String(value ?? '')) value = readValue(input);
	}

	$effect(() => {
		if (!canTogglePassword) passwordRevealed = false;
	});

	function estimatePasswordStrength(password: string): PasswordStrengthResult {
		const length = [...password].length;
		const variety = new Set(password.toLowerCase()).size;
		if (length >= 16 && variety >= 10)
			return { score: 4, label: i18n.text('Length and variety: High') };
		if (length >= 12 && variety >= 8)
			return { score: 3, label: i18n.text('Length and variety: Moderate') };
		if (length >= 8 && variety >= 5)
			return { score: 2, label: i18n.text('Length and variety: Low') };
		return { score: 1, label: i18n.text('Length and variety: Very low') };
	}

	function keepInputFocus(event: PointerEvent) {
		if (event.button === 0 && inputElement.matches(':focus')) event.preventDefault();
	}

	function togglePassword() {
		const input = inputElement;
		readChangedValue(input);
		const { selectionStart, selectionEnd, selectionDirection } = input;
		passwordRevealed = !passwordRevealed;
		if (selectionStart === null || selectionEnd === null) return;
		void tick().then(() => {
			if (input.selectionStart !== null) {
				input.setSelectionRange(selectionStart, selectionEnd, selectionDirection ?? undefined);
			}
		});
	}

	function clear() {
		if (inputElement.disabled || inputElement.readOnly) return;
		inputElement.value = '';
		inputElement.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
		inputElement.focus();
	}

	function step(direction: number) {
		if (inputElement.disabled || inputElement.readOnly) return;
		if (inputElement.step === 'any') {
			inputElement.valueAsNumber = Number(inputElement.value) + direction;
		} else {
			inputElement.stepUp(direction);
		}
		inputElement.dispatchEvent(new Event('input', { bubbles: true }));
	}

	function startStepping(event: PointerEvent, direction: number) {
		if (!event.isPrimary || event.button !== 0) return;
		stopStepping();
		event.preventDefault();
		inputElement.focus();
		step(direction);
		function again() {
			step(direction);
			repeat = setTimeout(again, 60);
		}
		repeat = setTimeout(again, 500);
	}

	function stopStepping() {
		clearTimeout(repeat);
	}
	onDestroy(stopStepping);
</script>

<div class="sl-field" class:invalid={isInvalid} class:disabled>
	<div class="sl-control sl-input sl-input-rows" class:custom-clear={clearable}>
		<label class="sl-field-content" for={id}>
			{#if label && !hideLabel}<span class="sl-field-label">{label}</span>{/if}
			<span class="sl-input-value">
				{#if leading}
					<span class="sl-input-leading" aria-hidden="true">{@render leading()}</span>
				{/if}
				{#if prefix}
					<span id={prefixId} class="sl-input-affix" aria-hidden="true">{prefix}</span>
				{/if}
				<input
					bind:this={inputElement}
					{id}
					type={canTogglePassword && passwordRevealed ? 'text' : type}
					defaultValue={initialValue}
					use:observeNativeValue={{
						read: readChangedValue,
						reset: (input) => (value = readValue(input))
					}}
					bind:value={
						() => value, (next) => (value = inputElement ? readValue(inputElement) : next)
					}
					use:syncValueDefault={defaultValue}
					{disabled}
					aria-label={hideLabel && label ? label : undefined}
					aria-invalid={isInvalid || (ariaInvalid ?? false)}
					aria-describedby={description}
					{...rest}
				/>
				{#if suffix}
					<span id={suffixId} class="sl-input-affix" aria-hidden="true">{suffix}</span>
				{/if}
			</span>
		</label>
		{#if clearable}
			<button
				class="sl-input-clear"
				type="button"
				aria-label={i18n.text('Clear input')}
				aria-hidden={!canClear}
				disabled={!canClear}
				onpointerdown={keepInputFocus}
				onclick={clear}
			>
				<svg aria-hidden="true" viewBox="0 0 20 20"><path d="M5 5l10 10M15 5 5 15" /></svg>
			</button>
		{/if}
		{#if canTogglePassword}
			<button
				type="button"
				{disabled}
				aria-label={i18n.text(passwordRevealed ? 'Hide password' : 'Show password')}
				aria-controls={id}
				onpointerdown={keepInputFocus}
				onclick={togglePassword}
			>
				<svg aria-hidden="true" viewBox="0 0 24 24">
					<path d="M2 12Q12 -3 22 12Q12 27 2 12Z M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0" />
					<path d={passwordRevealed ? 'M3 3L21 21' : ''} />
				</svg>
			</button>
		{/if}
		{#if type === 'number'}
			{#snippet stepButton(direction: number)}
				<button
					type="button"
					disabled={disabled || rest.readonly}
					aria-label={i18n.text(direction === 1 ? 'Increase value' : 'Decrease value')}
					onpointerdown={(event) => startStepping(event, direction)}
					onpointerup={stopStepping}
					onpointerleave={stopStepping}
					onpointercancel={stopStepping}
					onclick={(event) => event.detail === 0 && step(direction)}
				>
					<svg aria-hidden="true" viewBox="0 0 20 20">
						<path d={direction > 0 ? 'M4 10h12M10 4v12' : 'M4 10h12'} />
					</svg>
				</button>
			{/snippet}
			{@render stepButton(-1)}
			{@render stepButton(1)}
		{/if}
		{#if success && !isInvalid}
			<span class="sl-input-success" role="img" aria-label={i18n.text('Success')}>
				<SuccessMark />
			</span>
		{/if}
	</div>
	<TextFieldMessage
		id={hintId}
		{message}
		invalid={hasError}
		{countId}
		{count}
		maxlength={rest.maxlength}
	/>
	{#if type === 'password' && passwordStrength}
		<div id={strengthId} aria-live="polite" aria-atomic="true">
			{#if strength}
				<div class="sl-field-hint password-strength" data-score={strength.score}>
					<span class="strength-meter" aria-hidden="true">
						<span class="filled"></span>
						<span class:filled={strength.score >= 2}></span>
						<span class:filled={strength.score >= 3}></span>
						<span class:filled={strength.score >= 4}></span>
					</span>
					<span>{strength.label}</span>
				</div>
			{/if}
		</div>
	{/if}
</div>

<style lang="sass">
.sl-input
	--_fill: var(--input-background-color)
	--_affix-gap: var(--input-affix-gap, min(.375em, .5rem))

	&:focus-within
		--_fill: var(--input-background-highlight-color)

.sl-input-leading
	display: grid
	align-self: center
	flex: none
	margin-inline-end: calc(var(--input-leading-gap, min(.5em, .5rem)) - var(--_affix-gap))
	width: var(--input-leading-size, 1em)
	color: var(--input-leading-color, var(--hint-color))

	:global(svg)
		width: 100%
		height: auto

	:global(svg:not([fill]))
		fill: currentColor

.sl-input-value
	display: flex
	align-items: baseline
	gap: var(--_affix-gap)

	input
		flex: 1 0 max(32px, 1ch)

.sl-input-affix
	max-inline-size: 40%
	overflow: hidden
	color: var(--input-affix-color, var(--hint-color))
	text-overflow: ellipsis
	white-space: nowrap

.sl-input-success
	flex: none
	margin-inline: .25em var(--input-horizontal-spacing)
	color: var(--input-success-color, var(--success-color))

input
	&[type="number"]
		appearance: textfield

		&::-webkit-inner-spin-button
			appearance: none

	&::-ms-reveal
		display: none

	@media (forced-colors: none)
		&:is(:autofill, :-webkit-autofill)
			-webkit-text-fill-color: var(--input-text-color, var(--text-color))
			box-shadow: 0 0 0 1lh var(--autofill-surface, var(--_fill)) inset

.custom-clear input[type="search"]::-webkit-search-cancel-button
	appearance: none

.sl-input-clear
	overflow: clip

	@media (prefers-reduced-motion: no-preference)
		transition-property: width, margin-inline-end, opacity, color, background-color, scale
		transition-timing-function: var(--sl-ease)

	&[aria-hidden="true"]
		width: 0
		margin-inline-end: 0
		opacity: 0
		pointer-events: none

.password-strength
	--strength-color: var(--accent)
	display: flex
	flex-wrap: wrap
	align-items: center
	gap: .25em .625em

	&[data-score="1"]
		--strength-color: var(--error-color)

	&[data-score="2"]
		--strength-color: var(--warning-color)

	&[data-score="4"]
		--strength-color: var(--success-color)

.strength-meter
	display: flex
	gap: .1875em

	span
		box-sizing: border-box
		width: 1em
		height: .3125em
		border-radius: 999px
		background: color-mix(in srgb, currentColor 25%, transparent)

		&.filled
			background: var(--strength-color)

		@media (forced-colors: active)
			forced-color-adjust: none
			border: 1px solid GrayText
			background: Canvas

			&.filled
				border-color: Highlight
				background: Highlight
</style>

<script lang="ts">
	import '../internal/choice-colors.css';
	import { getContext, onMount } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { onFormReset } from '../internal/form-reset.ts';
	import { RADIO_GROUP, type RadioGroupContext } from '../internal/radio-context.ts';

	interface Props extends Omit<HTMLInputAttributes, 'type' | 'value' | 'checked' | 'defaultValue'> {
		value: unknown;
		label?: string;
		disabled?: boolean;
		/** Standalone binding when used without a <RadioGroup>. */
		group?: unknown;
		/** Standalone group name (ignored inside a <RadioGroup>). */
		name?: string;
		class?: string;
	}

	let {
		value,
		label = '',
		disabled = false,
		defaultChecked = false,
		group = $bindable(),
		name,
		form,
		required,
		onchange,
		class: klass = '',
		...rest
	}: Props = $props();

	const ctx = getContext<RadioGroupContext | undefined>(RADIO_GROUP);
	let mounted = $state(false);
	const selected = $derived(
		ctx
			? ctx.value === value
			: group === value || (!mounted && group === undefined && defaultChecked)
	);
	const selectedByDefault = $derived(
		ctx ? ctx.defaultValue !== undefined && ctx.defaultValue === value : defaultChecked
	);
	const isDisabled = $derived(disabled || (ctx?.disabled ?? false));
	const groupName = $derived(ctx?.name ?? name);

	onMount(() => {
		if (!ctx && group === undefined && defaultChecked) group = value;
		mounted = true;
	});

	function select(next: unknown) {
		if (ctx) ctx.value = next;
		else group = next;
	}

	function syncFormReset(input: HTMLInputElement) {
		const destroy = onFormReset(input, () => {
			if (input.checked) select(value);
			else if (selected) select(undefined);
		});
		return { destroy };
	}
</script>

<label class="sl-radio {klass}" class:disabled={isDisabled}>
	<span class="sl-radio-box">
		<input
			{...rest}
			use:syncFormReset
			type="radio"
			name={groupName}
			form={ctx?.form ?? form}
			required={ctx?.required || required}
			value={String(value)}
			defaultChecked={selectedByDefault}
			checked={selected}
			disabled={isDisabled}
			onchange={(event) => {
				if (!isDisabled && event.currentTarget.checked) select(value);
				onchange?.(event);
			}}
		/>
		<span class="sl-radio-dot"></span>
	</span>
	{#if label}<span class="sl-radio-label">{label}</span>{/if}
</label>

<style lang="sass">
.sl-radio
	display: inline-flex
	align-items: center
	gap: var(--spacing-f2)
	cursor: pointer
	user-select: none

	@media (pointer: coarse)
		min-height: var(--sl-touch-target)
		touch-action: manipulation

	&.disabled
		cursor: not-allowed
		opacity: var(--sl-disabled-opacity)

	.sl-radio-box
		position: relative
		flex: none
		width: var(--radio-size, 1.125rem)
		height: var(--radio-size, 1.125rem)
		box-sizing: border-box
		border: 1px solid var(--input-border-color)
		border-radius: 50%
		background-color: var(--checkbox-background-color)
		transition: background-color var(--sl-duration, 180ms) var(--sl-ease, ease-out), border-color var(--sl-duration, 180ms) var(--sl-ease, ease-out), transform var(--sl-duration, 180ms) var(--sl-ease, ease-out)

		&:has(input:checked)
			border-color: transparent
			background-color: var(--checkbox-checked-background-color, var(--accent-strong))

	&:hover:where(:not(.disabled)) .sl-radio-box:not(:has(input:checked))
		border-color: var(--accent)

	@media (prefers-reduced-motion: no-preference)
		&:active:where(:not(.disabled)) .sl-radio-box
			transform: scale(.96)

	input
		position: absolute
		inset: 0
		width: 100%
		height: 100%
		margin: 0
		opacity: 0
		cursor: inherit

	input:focus-visible ~ .sl-radio-dot
		outline: 2px solid var(--checkbox-focus-shadow, var(--accent))
		outline-offset: 2px

	.sl-radio-dot
		position: absolute
		inset: 0
		border-radius: 50%
		display: flex
		pointer-events: none

		&::after
			content: ""
			margin: auto
			width: 38%
			height: 38%
			border-radius: 50%
			background-color: var(--checkbox-checkmark-color, var(--accent-contrast))
			opacity: 0
			transition: opacity var(--sl-duration, 180ms) var(--sl-ease, ease-out)

	@media (prefers-reduced-motion: no-preference)
		.sl-radio-dot::after
			transition-property: opacity, scale
			transition-duration: var(--sl-duration), calc(var(--sl-settle) * var(--sl-duration))
			transition-timing-function: var(--sl-ease), var(--sl-spring)

		.sl-radio-box:not(:has(input:checked)) .sl-radio-dot::after
			scale: .45

	input:checked ~ .sl-radio-dot::after
		opacity: 1

	.sl-radio-label
		line-height: var(--common-line-height)
		overflow-wrap: anywhere

@media (forced-colors: active)
	.sl-radio
		.sl-radio-box
			border: none
		input
			opacity: 1
		.sl-radio-dot
			display: none
</style>

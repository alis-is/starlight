<script lang="ts">
	import '../internal/choice-colors.css';
	import { untrack } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { syncCheckedDefault, syncFormReset } from '../internal/form-reset.ts';
	interface Props extends Omit<HTMLInputAttributes, 'type'> {
		label?: string;
		checked?: boolean;
		crossedOutIfNotChecked?: boolean;
		class?: string;
	}

	let {
		label = '',
		defaultChecked = false,
		checked = $bindable(defaultChecked ?? false),
		crossedOutIfNotChecked = false,
		class: _class = '',
		...rest
	}: Props = $props();
	const initialChecked = untrack(() => checked);
	let input: HTMLInputElement;
</script>

<label class="toggle-container {_class}" class:disabled={rest.disabled}>
	<div class="slider-container">
		<input
			bind:this={input}
			type="checkbox"
			defaultChecked={initialChecked}
			bind:checked={() => checked, (next) => (checked = input?.checked ?? next)}
			use:syncFormReset={(control) => (checked = control.checked)}
			use:syncCheckedDefault={defaultChecked ?? false}
			{...rest}
		/>
		<span class="slider"></span>
	</div>
	{#if label}
		<div class="label" class:crossed-out={crossedOutIfNotChecked && !checked}>{label}</div>
	{/if}
</label>

<style lang="sass">
.toggle-container
	cursor: pointer
	display: inline-flex
	user-select: none
	align-items: center
	width: 100%

	@media (pointer: coarse)
		min-height: var(--sl-touch-target)
		touch-action: manipulation

	&.disabled
		opacity: var(--sl-disabled-opacity)
		cursor: not-allowed

	.slider-container
		position: relative
		flex: none
		border: var(--toggle-border)
		min-width: calc(var(--toggle-size) * 1.75)
		height: var(--toggle-size)

	.label
		line-height: var(--common-line-height)
		margin-inline-start: var(--checkbox-label-padding-left)
		overflow-wrap: anywhere

		&.crossed-out
			text-decoration: line-through

	.slider
		position: absolute
		inset: 0
		pointer-events: none
		background-color: var(--toggle-background-color)
		border-radius: var(--toggle-border-radius, var(--toggle-size))
		transition: background-color var(--sl-duration, 180ms) var(--sl-ease, ease-out)

	.slider:dir(rtl)
		scale: -1 1

	.slider::before
		position: absolute
		content: ""
		height: calc(var(--toggle-size) * .76)
		width: calc(var(--toggle-size) * .76)
		left: calc(var(--toggle-size) * .12)
		bottom: calc(var(--toggle-size) * .12)
		background-color: var(--toggle-knob-color)
		border-radius: var(--toggle-border-radius, var(--toggle-size))
		transition: background-color var(--sl-duration, 180ms) var(--sl-ease, ease-out)

		@media (prefers-reduced-motion: no-preference)
			transition-property: background-color, translate, scale
			transition-duration: var(--sl-duration), calc(var(--sl-settle) * var(--sl-duration)), calc(1.3 * var(--sl-duration))
			transition-timing-function: var(--sl-ease), var(--sl-spring), var(--sl-spring)

	input
		position: absolute
		inset: 0
		width: 100%
		height: 100%
		margin: 0
		opacity: 0
		cursor: inherit

	&:hover input:enabled:not(:checked) + .slider
		background-color: color-mix(in srgb, var(--toggle-background-color), var(--text-color) 12%)

	@media (prefers-reduced-motion: no-preference)
		// Stretch toward the other end while keeping the outside edge anchored.
		&:active input:enabled + .slider::before
			scale: 1.2 .94
			translate: calc(var(--toggle-size) * .075)
			transition-duration: var(--sl-duration), calc(var(--sl-press) * var(--sl-duration))

		&:active input:enabled:checked + .slider::before
			translate: calc(var(--toggle-size) * .675)

	input:checked + .slider
		background-color: var(--toggle-checked-background-color, var(--accent-strong))

	input:focus-visible + .slider
		outline: 2px solid var(--toggle-focus-shadow, var(--accent))
		outline-offset: 2px

	input:checked + .slider::before
		translate: calc(var(--toggle-size) * .75)
		background-color: var(--toggle-checked-knob-color, var(--accent-contrast))

@media (forced-colors: active)
	.toggle-container
		.slider
			forced-color-adjust: none
			box-shadow: inset 0 0 0 1px ButtonText
			--toggle-background-color: Canvas
			--toggle-knob-color: ButtonText
			--toggle-checked-background-color: Highlight
			--toggle-checked-knob-color: HighlightText
			--toggle-focus-shadow: Highlight
</style>

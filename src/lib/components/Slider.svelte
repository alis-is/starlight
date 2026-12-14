<script lang="ts">
	import '../internal/track-colors.css';
	import { untrack } from 'svelte';
	import { syncFormReset, syncValueDefault } from '../internal/form-reset.ts';

	interface Props {
		value?: number;
		defaultValue?: number;
		name?: string;
		form?: string;
		min?: number;
		max?: number;
		step?: number;
		disabled?: boolean;
		label?: string;
		/** Show the current value next to the label. */
		showValue?: boolean;
		class?: string;
		[key: string]: any;
	}

	const uid = $props.id();
	let {
		id = uid,
		defaultValue,
		value = $bindable(defaultValue ?? 0),
		min = 0,
		max = 100,
		step = 1,
		disabled = false,
		label = '',
		showValue = false,
		class: klass = '',
		...rest
	}: Props = $props();

	const initialValue = untrack(() => value ?? '');
	const percent = $derived(max === min ? 0 : ((value - min) / (max - min)) * 100);
	let input: HTMLInputElement;
</script>

<div class="sl-slider {klass}" class:disabled style:--sl-slider-fill="{percent}%">
	{#if label || showValue}
		<div class="sl-slider-head">
			{#if label}<label for={id} class="sl-field-label">{label}</label>{/if}
			{#if showValue}<span class="sl-slider-value">{value}</span>{/if}
		</div>
	{/if}
	<input
		bind:this={input}
		{id}
		type="range"
		{min}
		{max}
		{step}
		{disabled}
		defaultValue={initialValue}
		bind:value={() => value, (next) => (value = input?.valueAsNumber ?? next)}
		use:syncFormReset={(control) => (value = control.valueAsNumber)}
		use:syncValueDefault={defaultValue ?? ''}
		{...rest}
	/>
</div>

<style lang="sass">
.sl-slider
	width: 100%

	&.disabled
		opacity: var(--sl-disabled-opacity)

	.sl-slider-head
		display: flex
		justify-content: space-between
		align-items: baseline

	.sl-slider-value
		font-variant-numeric: tabular-nums
		font-weight: 600
		color: var(--text-color)

	input[type="range"]
		--track: var(--slider-track-color, var(--progress-bar-background-color))
		-webkit-appearance: none
		appearance: none
		margin: 0
		width: 100%
		height: var(--slider-thumb-size, 18px)
		background: transparent
		cursor: pointer

		@media (pointer: coarse)
			min-height: var(--sl-touch-target)
			touch-action: pan-y pinch-zoom

		&:disabled
			cursor: not-allowed

		@media (prefers-reduced-motion: no-preference)
			&:enabled:hover
				--thumb-scale: 1.05

			&:enabled:active
				--thumb-scale: .84, 1.14

		&::-webkit-slider-runnable-track
			height: var(--slider-track-height, 5px)
			border-radius: 999px
			background: linear-gradient(var(--fill-direction, to right), var(--accent) var(--sl-slider-fill), var(--track) var(--sl-slider-fill))

		&:dir(rtl)::-webkit-slider-runnable-track
			--fill-direction: to left

		&::-moz-range-track
			height: var(--slider-track-height, 5px)
			border-radius: 999px
			background-color: var(--track)

		&::-moz-range-progress
			height: var(--slider-track-height, 5px)
			border-radius: 999px
			background-color: var(--accent)

		&::-webkit-slider-thumb
			-webkit-appearance: none
			appearance: none
			margin-top: calc((var(--slider-track-height, 5px) - var(--slider-thumb-size, 18px)) / 2)

		@each $thumb in ("::-webkit-slider-thumb", "::-moz-range-thumb")
			&#{$thumb}
				box-sizing: border-box
				width: var(--slider-thumb-size, 18px)
				height: var(--slider-thumb-size, 18px)
				border-radius: 50%
				background-color: var(--slider-thumb-color, var(--accent))
				border: 2px solid var(--slider-thumb-border-color, var(--accent-contrast))
				transform: scale(var(--thumb-scale, 1))
				transition: transform calc(1.4 * var(--sl-duration)) var(--sl-spring)

			&:focus-visible#{$thumb}
				outline: var(--sl-focus-ring, 2px solid var(--accent))
				outline-offset: 2px

@media (forced-colors: active)
	.sl-slider input[type="range"]
		forced-color-adjust: none
		--slider-track-color: CanvasText
		--accent: Highlight
		--slider-thumb-color: Highlight
		--slider-thumb-border-color: Canvas
</style>

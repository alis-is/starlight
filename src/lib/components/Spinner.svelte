<script lang="ts">
	import '../internal/spin.css';
	import { getLocale } from '../internal/locale.ts';
	interface Props {
		/** Diameter in pixels. */
		size?: number;
		/** Stroke thickness in pixels. */
		thickness?: number;
		variant?: 'ring' | 'star';
		label?: string;
		class?: string;
	}

	const i18n = getLocale();
	let {
		variant = 'ring',
		size = 24,
		thickness = 3,
		label = i18n.text('Loading'),
		class: klass = ''
	}: Props = $props();
</script>

<span
	class="sl-spinner {klass}"
	class:star={variant === 'star'}
	role="status"
	aria-label={label}
	style:--sl-spinner-size="{size}px"
	style:--sl-spinner-thickness="{thickness}px"
>
	{#if variant === 'star'}
		<svg viewBox="-16 -16 32 32" aria-hidden="true">
			<path d="M0-16Q1-1 16 0Q1 1 0 16Q-1 1-16 0Q-1-1 0-16Z" />
		</svg>
	{/if}
</span>

<style lang="sass">
.sl-spinner
	display: inline-block
	vertical-align: middle
	flex: none
	box-sizing: border-box
	width: var(--sl-spinner-size)
	height: var(--sl-spinner-size)
	border: var(--sl-spinner-thickness) solid var(--spinner-track-color, rgba(127, 127, 127, 0.2))
	border-top-color: var(--spinner-color, var(--accent))
	border-radius: 50%
	animation: sl-spin 0.8s linear infinite

	&.star
		border: none
		fill: var(--spinner-color, var(--accent))
		animation: sl-pulse 1.2s ease-in-out infinite

		svg
			display: block
			width: 100%

@keyframes sl-pulse
	0%
		transform: scale(.72)
		opacity: .6
	50%
		transform: scale(1)
		opacity: 1
	100%
		transform: scale(.72) rotate(90deg)
		opacity: .6

@media (prefers-reduced-motion: reduce)
	.sl-spinner, .sl-spinner.star
		animation: none

@media (forced-colors: active)
	.sl-spinner
		forced-color-adjust: none
		--spinner-track-color: GrayText
		--spinner-color: Highlight
</style>

<script lang="ts" module>
	import '../internal/spin.css';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	export interface ButtonProps extends HTMLButtonAttributes {
		label?: string;
		/** @deprecated Use label. */
		text?: string;
		variant?: 'primary' | 'secondary' | 'ghost' | 'destructive';
		/** A square button. Use label or aria-label for its accessible name. */
		iconOnly?: boolean;
		loading?: boolean;
		/** Shows a checkmark unless loading or failure is true. */
		success?: boolean;
		/** Shows a failure mark unless loading is true. The button remains available for retry. */
		failure?: boolean;
	}
</script>

<script lang="ts">
	import { getLocale } from '../internal/locale.ts';
	const outcomeId = $props.id();

	const i18n = getLocale();
	let {
		label,
		text,
		variant = 'primary',
		iconOnly,
		loading,
		success,
		failure,
		disabled,
		class: klass,
		children,
		...rest
	}: ButtonProps = $props();

	const actualText = $derived(label || text);
	const outcome = $derived(
		loading ? undefined : failure ? 'failure' : success ? 'success' : undefined
	);
</script>

<button
	aria-label={iconOnly && actualText ? actualText : undefined}
	{...rest}
	class="button {variant} {klass}"
	class:icon-only={iconOnly}
	class:loading
	class:success={outcome === 'success'}
	class:failure={outcome === 'failure'}
	class:disabled
	disabled={disabled || loading}
	aria-busy={loading || rest['aria-busy']}
	aria-describedby={outcome
		? [rest['aria-describedby'], outcomeId].filter(Boolean).join(' ')
		: rest['aria-describedby']}
>
	<span class="button-content">
		{#if children}{@render children()}{:else}{actualText}{/if}
	</span>
	<span class="failure-indicator" aria-hidden="true"></span>
	{#if outcome}<span id={outcomeId} hidden>
			{i18n.text(outcome === 'failure' ? 'Failed' : 'Success')}
		</span>{/if}
</button>

<style lang="sass">
.button
	cursor: pointer
	display: inline-block
	box-sizing: border-box
	vertical-align: middle
	max-width: 100%
	min-height: var(--button-height, var(--sl-control-height))
	overflow-wrap: anywhere
	position: relative
	line-height: var(--button-line-height, 1.25)
	background-color: var(--button-background-color)
	background-image: var(--button-background-image, var(--accent-gradient, none))
	color: var(--button-text-color)
	padding: var(--button-vertical-spacing) var(--button-horizontal-spacing)
	border-radius: var(--button-border-radius, var(--border-radius))
	font-size: var(--button-font-size, .875rem)
	font-weight: var(--button-font-weight, 600)
	white-space: var(--button-whitespace)
	text-transform: var(--button-text-transform, none)
	text-align: var(--button-text-align, center)
	text-decoration: var(--button-text-decoration)
	border: var(--button-border)
	outline: var(--button-outline)
	font-family: var(--button-font-family, inherit)
	overflow: var(--button-overflow, hidden)
	text-overflow: var(--button-text-overflow, ellipsis)
	letter-spacing: var(--button-letter-spacing, var(--letter-spacing))
	background-size: var(--button-background-size)
	box-shadow: var(--button-box-shadow)
	background-position: var(--button-background-position, 0% 50%)
	width: var(--button-width, 100%)
	height: var(--button-height)

	&:not(.primary)
		--button-background-color: transparent
		--button-background-image: none
		--button-hover-background-image: none
		--button-text-color: var(--text-color)
		--button-hover-text-color: var(--button-text-color)

	&.secondary
		--button-box-shadow: inset 0 0 0 1px var(--input-border-color)
		--button-hover-background-color: var(--accent-soft)
		--button-hover-box-shadow: inset 0 0 0 1px var(--hint-color)

	&.ghost
		--button-hover-background-color: color-mix(in srgb, var(--text-color) 7%, transparent)

	&.destructive
		--button-background-color: var(--button-destructive-color, #c33b4a)
		--button-text-color: white
		--button-hover-background-color: color-mix(in srgb, var(--button-background-color) 88%, black)

	@media (pointer: coarse)
		min-height: var(--sl-touch-target)
		touch-action: manipulation

	&.icon-only
		padding: 0
		width: var(--button-icon-size, var(--sl-control-height))
		min-height: 0
		aspect-ratio: 1

		@media (pointer: coarse)
			min-width: var(--sl-touch-target)
			min-height: var(--sl-touch-target)

	&:focus-visible
		outline: var(--sl-focus-ring)
		outline-offset: var(--button-focus-offset, 2px)

	&:enabled:hover
		color: var(--button-hover-text-color)
		background-color: var(--button-hover-background-color)
		background-image: var(--button-hover-background-image, var(--accent-gradient-strong, none))
		box-shadow: var(--button-hover-box-shadow)

	&:enabled:active
		background-color: color-mix(in srgb, var(--button-hover-background-color) 93%, black)
		box-shadow: var(--button-active-box-shadow, var(--button-hover-box-shadow))

	@media (prefers-reduced-motion: no-preference)
		transition: var(--button-transition, background-color var(--sl-duration), color var(--sl-duration), box-shadow var(--sl-duration), border-radius var(--_shape-time, calc(var(--sl-settle) * var(--sl-duration))) var(--sl-spring))

		&:enabled:active
			--_shape-time: calc(var(--sl-press) * var(--sl-duration))
			border-radius: var(--button-pressed-radius, min(.3em, var(--button-border-radius, var(--border-radius))))

	&:disabled:not(.loading), &.disabled
		cursor: not-allowed
		opacity: var(--sl-disabled-opacity)
		background-image: none

	&.loading
		cursor: progress

	&.loading, &.success, &.failure
		.button-content
			opacity: 0

	&::before, &::after
		content: ""

	&::before, &::after, .failure-indicator
		position: absolute
		inset: 0
		margin: auto
		box-sizing: border-box
		width: 1.25em
		height: 1.25em
		pointer-events: none
		opacity: 0
		scale: .85

	&::before
		border-radius: 50%
		border: 2px solid currentColor
		border-inline-end-color: transparent

	&::after, .failure-indicator
		background-color: currentColor

	&::after
		clip-path: polygon(8% 50%, 18% 40%, 40% 62%, 82% 20%, 92% 30%, 40% 82%)

	.failure-indicator
		clip-path: polygon(22% 12%, 50% 40%, 78% 12%, 88% 22%, 60% 50%, 88% 78%, 78% 88%, 50% 60%, 22% 88%, 12% 78%, 40% 50%, 12% 22%)

	&.loading::before, &.success::after, &.failure .failure-indicator
		opacity: 1
		scale: 1

	@media (prefers-reduced-motion: no-preference)
		.button-content
			transition: opacity var(--sl-duration) var(--sl-ease)

		&::before, &::after, .failure-indicator
			transition: opacity var(--sl-duration) var(--sl-ease), scale var(--sl-duration) var(--sl-spring)

		&.loading::before
			animation: sl-spin .8s linear infinite

	@media (forced-colors: active)
		&:not(.ghost)
			box-shadow: none
			outline: 1px solid ButtonText
			outline-offset: -1px

		&:focus-visible
			outline: 2px solid Highlight
			outline-offset: 2px

		&::before, &::after, .failure-indicator
			forced-color-adjust: none
			color: ButtonText

	:global(svg:not([fill]))
		fill: currentColor

.button-content
	display: block
	overflow: inherit
	text-overflow: inherit

	&:has(> :global(svg)), .icon-only &
		display: flex
		align-items: center
		justify-content: center
		gap: .5em

		> :global(svg)
			flex: none
			width: 1.35em
			height: 1.35em

</style>

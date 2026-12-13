<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		width?: string;
		height?: string;
		/** Render as a circle (uses `width` as the diameter). */
		circle?: boolean;
		radius?: string;
		class?: string;
		/** Keep children in layout but hidden and inert until loading ends. */
		loading?: boolean;
		/** Fade between the placeholder and children when loading changes. */
		crossfade?: boolean;
		children?: Snippet;
	}

	let {
		width,
		height,
		circle = false,
		radius,
		class: klass = '',
		loading = true,
		crossfade = false,
		children
	}: Props = $props();
</script>

{#snippet placeholder()}
	<div
		class="sl-skeleton {klass}"
		class:circle
		style:width
		style:height={circle ? width : height}
		style:border-radius={circle ? '50%' : radius}
		aria-hidden="true"
	></div>
{/snippet}

{#if children}
	<div class="sl-skeleton-slot" class:crossfade aria-busy={loading}>
		{@render placeholder()}
		<div class="sl-skeleton-content" inert={loading}>{@render children()}</div>
	</div>
{:else if loading}
	{@render placeholder()}
{/if}

<style lang="sass">
.sl-skeleton
	width: 100%
	height: 1em
	border-radius: var(--skeleton-radius, calc(var(--border-radius) / 2))
	pointer-events: none

	&::before
		content: ""
		display: block
		height: 100%
		border-radius: inherit
		background: var(--skeleton-color, color-mix(in srgb, var(--hint-color) 22%, transparent))

.sl-skeleton-slot
	display: grid
	grid-template-columns: minmax(0, 1fr)
	align-items: center

	> *
		grid-area: 1 / 1

	&[aria-busy="false"] .sl-skeleton, .sl-skeleton-content[inert]
		visibility: hidden
		opacity: 0

	&[aria-busy="false"] .sl-skeleton::before
		animation-play-state: paused

@media (prefers-reduced-motion: no-preference)
	.sl-skeleton::before
		animation: sl-skeleton-pulse 1.7s ease-in-out infinite

	.sl-skeleton-slot.crossfade > *
		transition: opacity var(--sl-duration, 150ms) var(--sl-ease, ease-out), visibility var(--sl-duration, 150ms)

@keyframes sl-skeleton-pulse
	50%
		opacity: .65

@media (forced-colors: active)
	.sl-skeleton
		forced-color-adjust: none
		--skeleton-color: GrayText
</style>

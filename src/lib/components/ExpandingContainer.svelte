<script lang="ts">
	import { ExpandingContainerDirection } from '../types.ts';
	import type { Snippet } from 'svelte';

	interface Props {
		isOpen?: boolean;
		direction?: ExpandingContainerDirection;
		children?: Snippet;
	}

	let {
		isOpen = false,
		direction = ExpandingContainerDirection.vertical,
		children
	}: Props = $props();
</script>

<div
	class:container-vertical={direction === ExpandingContainerDirection.vertical}
	class:container-horizontal={direction === ExpandingContainerDirection.horizontal}
	class:open={isOpen}
	inert={!isOpen}
>
	<div class="content">
		{@render children?.()}
	</div>
</div>

<style lang="sass">
.container-vertical, .container-horizontal
	// Let the browser track content changes without measuring both axes on every toggle.
	interpolate-size: allow-keywords
	overflow: var(--expanding-container-overflow, hidden)
	position: relative

	.content
		padding: var(--expanding-container-padding, 0)

.container-vertical
	height: var(--expanding-container-collapsed-height, 0)
	max-height: var(--expanding-container-max-height)
	transition: height var(--expanding-container-transition-duration, calc(1.4 * var(--sl-duration, 150ms))) var(--sl-ease, ease-in-out)

	&.open
		height: var(--expanding-container-expanded-height, auto)

.container-horizontal
	width: var(--expanding-container-collapsed-width, 0)
	max-width: var(--expanding-container-max-width)
	transition: width var(--expanding-container-transition-duration, calc(1.4 * var(--sl-duration, 150ms))) var(--sl-ease, ease-in-out)
	height: 100%

	&.open
		width: var(--expanding-container-expanded-width, auto)

	.content
		height: 100%
		width: max-content

// Grid tracks also interpolate intrinsic content in browsers without auto sizing transitions.
@supports not (interpolate-size: allow-keywords)
	.container-vertical
		display: grid
		height: auto
		min-height: var(--expanding-container-collapsed-height, 0)
		grid-template-rows: 0fr
		transition-property: grid-template-rows

		.content
			min-height: 0
			overflow: hidden

		&.open
			grid-template-rows: 1fr

@media (prefers-reduced-motion: reduce)
	.container-vertical, .container-horizontal
		transition: none
</style>

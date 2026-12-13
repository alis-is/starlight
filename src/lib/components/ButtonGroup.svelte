<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	interface Props extends HTMLAttributes<HTMLDivElement> {
		label?: string;
		orientation?: 'horizontal' | 'vertical';
		children: Snippet;
	}

	let { label, orientation = 'horizontal', class: klass, children, ...rest }: Props = $props();
</script>

<div role="group" aria-label={label} {...rest} class={['sl-button-group', orientation, klass]}>
	{@render children()}
</div>

<style lang="sass">
.sl-button-group
	--_outer-radius: var(--button-group-radius, var(--button-border-radius, var(--border-radius, 8px)))
	--_seam-radius: var(--button-group-seam-radius, 2px)
	--button-width: auto
	display: inline-flex
	max-inline-size: 100%
	gap: var(--button-group-gap, 1px)
	vertical-align: middle

	&.vertical
		flex-direction: column

	> :global(.button)
		--_start-radius: var(--_seam-radius)
		--_end-radius: var(--_seam-radius)
		--button-pressed-radius: var(--_start-radius) var(--_end-radius) var(--_end-radius) var(--_start-radius)
		position: relative
		min-inline-size: 0
		min-block-size: var(--sl-control-height, 2rem)
		border-start-start-radius: var(--_start-radius)
		border-end-start-radius: var(--_start-radius)
		border-start-end-radius: var(--_end-radius)
		border-end-end-radius: var(--_end-radius)

		@media (pointer: coarse)
			min-block-size: var(--sl-touch-target, 2.75rem)

	> :global(.button:first-child)
		--_start-radius: var(--_outer-radius)

	> :global(.button:last-child)
		--_end-radius: var(--_outer-radius)

	> :global(.button:focus-visible)
		z-index: 1

	&.horizontal:dir(rtl) > :global(.button)
		--button-pressed-radius: var(--_end-radius) var(--_start-radius) var(--_start-radius) var(--_end-radius)

	&.vertical > :global(.button)
		--button-pressed-radius: var(--_start-radius) var(--_start-radius) var(--_end-radius) var(--_end-radius)
		border-start-start-radius: var(--_start-radius)
		border-start-end-radius: var(--_start-radius)
		border-end-start-radius: var(--_end-radius)
		border-end-end-radius: var(--_end-radius)

	@media (prefers-reduced-motion: no-preference)
		> :global(.button:enabled:active)
			--_seam-radius: var(--button-group-pressed-seam-radius, 8px)
			--_outer-radius: var(--button-group-pressed-outer-radius, 4px)

		> :global(.button:has(+ .button:enabled:active))
			--_end-radius: var(--button-group-adjacent-radius, 6px)

		> :global(.button:enabled:active + .button)
			--_start-radius: var(--button-group-adjacent-radius, 6px)
</style>

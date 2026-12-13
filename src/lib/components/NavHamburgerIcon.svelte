<script lang="ts">
	let { expanded = false }: { expanded?: boolean } = $props();
</script>

<svg
	aria-hidden="true"
	viewBox="0 0 24 24"
	class:expanded
	stroke="currentColor"
	stroke-width="2"
	stroke-linecap="round"
>
	<path d="M2 12h20" />
	<path d="M2 12h20" />
	<path d="M2 12h20" />
</svg>

<style lang="sass">
svg
	place-self: center
	width: var(--nav-menu-icon-size, 1.5rem)
	height: var(--nav-menu-icon-size, 1.5rem)

path
	transform-origin: center
	transform: translateX(-5px) scaleX(.5)

	&:first-child
		transform: translate(-2px, -8px) scaleX(.8)

	&:last-child
		transform: translateY(8px)

	@media (prefers-reduced-motion: no-preference)
		transition: transform var(--sl-duration, 150ms) var(--sl-ease, ease-out)

.expanded path
	transform: scaleX(0)

	&:first-child
		transform: rotate(45deg)

	&:last-child
		transform: rotate(-45deg)
</style>

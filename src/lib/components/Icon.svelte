<script lang="ts">
	import type { Icon as IconType } from '../types.ts';

	interface Props {
		icon: IconType;
		class?: string;
		onclick?: () => void;
	}

	let { icon, class: kclass = '', onclick }: Props = $props();
</script>

{#if onclick}
	<button type="button" class="icon {kclass}" {onclick}>
		{#if 'family' in icon}
			<i class="{icon.family} {icon.id}"></i>
		{:else}
			{@const Comp = icon}
			<Comp />
		{/if}
	</button>
{:else}
	<div class="icon {kclass}">
		{#if 'family' in icon}
			<i class="{icon.family} {icon.id}"></i>
		{:else}
			{@const Comp = icon}
			<Comp />
		{/if}
	</div>
{/if}

<style lang="sass">
.icon
	width: var(--icon-size, auto)
	height: var(--icon-size, auto)
	fill: var(--icon-color, currentColor)

button.icon
	background: none
	border: none
	padding: 0
	cursor: pointer
	display: inline-flex
	align-items: center
	justify-content: center
	color: inherit
	border-radius: calc(var(--border-radius) / 2)
	transition: background-color var(--sl-duration), color var(--sl-duration), scale var(--sl-duration) var(--sl-ease)

	&:hover, &:focus-visible
		color: var(--accent)

	&:enabled:active
		background-color: var(--sl-pressed)

	@media (prefers-reduced-motion: no-preference)
		&:active
			scale: .96
</style>

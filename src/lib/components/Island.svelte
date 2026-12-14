<script lang="ts">
	import '../internal/card.css';
	import '../internal/nav-size.css';
	import { getLocale } from '../internal/locale.ts';
	import AngleRight from '../icons/angle-right.svelte';
	import AngleLeft from '../icons/angle-left.svelte';
	import { ExpandingContainerDirection } from '../types.ts';
	import Button from './Button.svelte';
	import ExpandingContainer from './ExpandingContainer.svelte';
	import type { Snippet } from 'svelte';

	interface Props {
		isOpen?: boolean;
		icon?: Snippet;
		onchange?: (isOpen: boolean) => void;
		/** @deprecated Use icon. */
		island_icon?: Snippet;
		children?: Snippet;
	}

	const i18n = getLocale();
	let {
		isOpen = $bindable(false),
		island_icon,
		icon: iconProp,
		onchange,
		children
	}: Props = $props();
	const icon = $derived(iconProp ?? island_icon);
</script>

<div class="island-wrap">
	<div class="island sl-card">
		<div class="island-icon" class:open={isOpen}>
			<Button
				type="button"
				aria-label={i18n.text('Toggle tools')}
				aria-expanded={isOpen}
				onclick={() => {
					isOpen = !isOpen;
					onchange?.(isOpen);
				}}
			>
				<div class="island-icon-content custom" class:open={isOpen}>
					{#if icon}{@render icon()}{:else}
						<AngleLeft />
					{/if}
				</div>
				<div class="island-icon-content chevron" class:open={isOpen}>
					<AngleRight />
				</div>
			</Button>
		</div>

		<ExpandingContainer direction={ExpandingContainerDirection.horizontal} {isOpen}>
			<div class="island-content" class:open={isOpen}>
				{@render children?.()}
			</div>
		</ExpandingContainer>
	</div>
</div>

<style lang="sass">
.island-wrap
	--button-focus-offset: -3px
	--card-vertical-spacing: 0
	--card-horizontal-spacing: 0

.island
	display: grid
	grid-template-columns: 1fr auto
	grid-template-areas: "tools-menu tools-icon"
	align-items: stretch

	// the toggle is a subtle, full-height ghost handle so the whole island reads
	// as one surface (the card clips the outer corners)
	--button-vertical-spacing: 0
	--button-horizontal-spacing: 0
	--button-border-radius: 0
	--button-height: 100%
	--button-width: var(--island-collapsed-width, var(--nav-menu-item-height))
	--button-background-color: transparent
	--button-background-image: none
	--button-box-shadow: none
	--button-hover-box-shadow: none
	--button-text-color: var(--accent)
	--button-hover-background-color: var(--accent-soft)
	--button-hover-background-image: none
	--button-hover-text-color: var(--accent)

	.island-icon
		cursor: pointer
		position: relative
		min-height: var(--island-collapsed-height, var(--nav-menu-item-height))
		width: var(--island-collapsed-width, var(--nav-menu-item-height))
		align-self: stretch
		justify-content: center
		align-items: center
		display: flex
		grid-area: tools-icon

		&.open
			--button-background-color: var(--accent-soft)

		.island-icon-content
			position: absolute
			inset: 0
			display: flex
			justify-content: center
			align-items: center
			transition: opacity var(--sl-duration, 0.2s), transform var(--sl-duration, 0.2s) var(--sl-ease, ease-in-out)

		.chevron
			opacity: 0
			transform: scale(0.5)

			&.open
				opacity: 1
				transform: scale(1)

		.custom
			opacity: 1

			&.open
				opacity: 0
				transform: scale(0.5)

		:global(svg)
			fill: currentColor
			width: var(--island-icon-width, var(--menu-item-icon-size, var(--common-line-height)))
			height: var(--island-icon-height, var(--menu-item-icon-size, var(--common-line-height)))

	.island-content
		display: flex
		align-items: center
		height: 100%
		box-sizing: border-box
		white-space: nowrap
		padding: 0

		&.open
			padding: var(--island-content-padding, var(--spacing-f2) var(--spacing))
			border-inline-end: 1px solid var(--frost-border-color)
</style>

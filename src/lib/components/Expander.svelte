<script lang="ts">
	import '../internal/card.css';
	import type { Snippet } from 'svelte';
	import ExpandingContainer from './ExpandingContainer.svelte';
	import AngleDown from '../svg/angle-down.svelte';

	interface Props {
		header?: Snippet;
		headerTitle?: Snippet<[{ title?: string }]>;
		/** @deprecated Use headerTitle. */
		header_title?: Snippet<[{ title?: string }]>;
		children: Snippet;
		icon?: Snippet;
		title?: string;
		isOpen?: boolean;
		onchange?: (isOpen: boolean) => void;
		/** @deprecated Use isOpen. */
		is_open?: boolean;
	}

	let {
		children,
		header,
		is_open = $bindable(),
		isOpen = $bindable(),
		onchange,
		title,
		header_title,
		headerTitle: titleSnippet,
		icon
	}: Props = $props();
	const id = $props.id();
	const headerTitle = $derived(titleSnippet ?? header_title);

	const expanded = $derived(isOpen ?? is_open ?? false);
	function setOpen(next: boolean) {
		if (next === expanded) return;
		if (isOpen === undefined && is_open !== undefined) is_open = next;
		else isOpen = next;
		onchange?.(next);
	}
	export function open() {
		setOpen(true);
	}
</script>

<div class="expander-wrap sl-card">
	{#if header}
		{@render header()}
	{:else}
		<button
			class="expander-header"
			type="button"
			aria-controls={id}
			aria-expanded={expanded}
			onclick={() => setOpen(!expanded)}
		>
			<span class="header-content">
				{#if headerTitle}
					{@render headerTitle({ title })}
				{:else}
					{title}
				{/if}
			</span>
			{#if icon}
				{@render icon()}
			{:else}
				<span class="icon" aria-hidden="true"><AngleDown /></span>
			{/if}
		</button>
	{/if}
	<ExpandingContainer isOpen={expanded}>
		<div {id} class="expander-content">
			{@render children()}
		</div>
	</ExpandingContainer>
</div>

<style lang="sass">
.expander-wrap
	padding: 0

.expander-header
	display: flex
	align-items: center
	justify-content: space-between
	gap: .75rem
	width: 100%
	padding: .75rem max(1rem, var(--spacing))
	text-align: start
	font: inherit
	font-weight: 500
	cursor: pointer
	border: none
	background-color: var(--expander-header-background-color, transparent)
	background-image: var(--expander-header-background-image, none)
	color: var(--text-color)
	transition: color var(--sl-duration), background-color var(--sl-duration)

	&:hover
		background-color: var(--expander-header-hover-background, var(--box-background-color))

	&:enabled:active
		background-color: var(--sl-pressed)

	&:focus-visible
		outline: var(--sl-focus-ring, 2px solid var(--accent))
		outline-offset: -3px
		border-radius: var(--border-radius)

	&[aria-expanded="true"]
		color: var(--primary-color, var(--accent))

		.icon
			transform: rotate(180deg)

.header-content
	overflow-wrap: anywhere

.icon
	display: flex
	flex: none
	width: 1rem
	fill: currentColor

	@media (prefers-reduced-motion: no-preference)
		transition: transform var(--expanding-container-transition-duration, calc(1.4 * var(--sl-duration, 150ms))) var(--sl-ease, ease-out)

.expander-content
	display: flow-root
	padding: max(.75rem, var(--spacing)) max(1rem, var(--spacing))
	border-top: 1px solid var(--frost-border-color)

	> :global(:first-child)
		margin-block-start: 0

	> :global(:last-child)
		margin-block-end: 0
</style>

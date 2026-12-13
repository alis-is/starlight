<script lang="ts" generics="T extends string | number">
	import { onMount, type Snippet } from 'svelte';
	import AngleDown from '../svg/angle-down.svelte';
	import ExpandingContainer from './ExpandingContainer.svelte';

	type Item = { label: string; value: T; disabled?: boolean };
	type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

	interface Props {
		items: Item[];
		value?: T[];
		defaultValue?: T[];
		multiple?: boolean;
		collapsible?: boolean;
		headingLevel?: HeadingLevel;
		label?: string;
		/** Expose expanded panels as named regions. */
		landmarks?: boolean;
		onchange?: (values: T[]) => void;
		panel: Snippet<[{ item: Item }]>;
		class?: string;
	}

	let {
		items,
		value = $bindable(),
		defaultValue = [],
		multiple = false,
		collapsible = true,
		headingLevel = 3,
		label,
		landmarks = false,
		onchange,
		panel,
		class: klass = ''
	}: Props = $props();

	const id = $props.id();
	const heading = $derived(`h${headingLevel}` as const);
	let root = $state<HTMLDivElement>();
	const requested = $derived(
		[...new Set(value ?? defaultValue)].filter((key) => items.some((i) => i.value === key))
	);
	const fallback = $derived(items.find((item) => !item.disabled));
	const expanded = $derived(
		requested.length
			? requested.slice(0, multiple ? undefined : 1)
			: collapsible || !fallback
				? []
				: [fallback.value]
	);

	onMount(() => {
		if (value === undefined) value = expanded;
	});

	function toggle(item: Item) {
		const isOpen = expanded.includes(item.value);
		if (item.disabled || (isOpen && !collapsible && expanded.length === 1)) return;
		value = isOpen
			? expanded.filter((key) => key !== item.value)
			: multiple
				? [...expanded, item.value]
				: [item.value];
		onchange?.(value);
	}

	function enabledHeaders() {
		return Array.from(
			root?.querySelectorAll<HTMLButtonElement>(
				':scope > .accordion-item > .accordion-heading > button:enabled'
			) ?? []
		);
	}

	function itemId(item: Item) {
		return `${id}-${typeof item.value}-${encodeURIComponent(JSON.stringify(String(item.value)))}`;
	}

	function onKeydown(event: KeyboardEvent) {
		if (
			event.defaultPrevented ||
			event.altKey ||
			event.ctrlKey ||
			event.metaKey ||
			!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)
		)
			return;
		const headers = enabledHeaders();
		if (!headers.length) return;
		const index = headers.indexOf(event.currentTarget as HTMLButtonElement);
		const offset = event.key === 'ArrowDown' ? 1 : -1;
		const next =
			event.key === 'Home'
				? headers[0]
				: event.key === 'End'
					? headers.at(-1)!
					: headers[(index + offset + headers.length) % headers.length];
		event.preventDefault();
		next.focus();
	}

	// A programmatic collapse can hide the element that held focus.
	$effect.pre(() => {
		const openValues = expanded;
		if (!root?.contains(document.activeElement)) return;
		items.forEach((item) => {
			if (openValues.includes(item.value)) return;
			const key = itemId(item);
			const currentPanel = document.getElementById(`${key}-panel`);
			if (!currentPanel?.contains(document.activeElement)) return;
			const header = document.getElementById(`${key}-header`);
			(item.disabled ? enabledHeaders()[0] : header)?.focus({ preventScroll: true });
		});
	});
</script>

<div class="sl-accordion {klass}" bind:this={root} role="group" aria-label={label}>
	{#each items as item (item.value)}
		{@const isOpen = expanded.includes(item.value)}
		{@const key = itemId(item)}
		{@const headerId = `${key}-header`}
		{@const panelId = `${key}-panel`}
		<section class="accordion-item">
			<svelte:element this={heading} class="accordion-heading">
				<button
					class="accordion-trigger"
					id={headerId}
					type="button"
					disabled={item.disabled}
					aria-disabled={isOpen && !collapsible && expanded.length === 1 ? true : undefined}
					aria-expanded={isOpen}
					aria-controls={panelId}
					onclick={() => toggle(item)}
					onkeydown={onKeydown}
				>
					<span>{item.label}</span>
					<span class="chevron" aria-hidden="true"><AngleDown /></span>
				</button>
			</svelte:element>
			<ExpandingContainer {isOpen}>
				<div
					class="accordion-panel"
					id={panelId}
					role={landmarks ? 'region' : undefined}
					aria-labelledby={landmarks ? headerId : undefined}
					aria-hidden={!isOpen || undefined}
				>
					{@render panel({ item })}
				</div>
			</ExpandingContainer>
		</section>
	{/each}
</div>

<style lang="sass">
.sl-accordion
	overflow: clip
	border: 1px solid var(--input-border-color)
	border-radius: var(--accordion-radius, var(--border-radius, 8px))
	background: var(--accordion-background, var(--card-background-color))

.accordion-item + .accordion-item
	border-block-start: 1px solid var(--frost-border-color)

.accordion-heading
	margin: 0

.accordion-trigger
	display: flex
	align-items: center
	justify-content: space-between
	gap: var(--spacing, 1rem)
	box-sizing: border-box
	inline-size: 100%
	min-block-size: var(--sl-control-height, 2rem)
	padding: max(.625rem, var(--spacing-f2)) max(.75rem, var(--spacing))
	border: 0
	background: transparent
	color: var(--text-color)
	text-align: start
	overflow-wrap: anywhere
	font: inherit
	font-size: .9375rem
	font-weight: 600
	cursor: pointer

	&:enabled:hover
		background-color: color-mix(in srgb, currentColor 5%, transparent)

	&:enabled:active
		background-color: var(--sl-pressed)

	&:focus-visible
		outline: var(--sl-focus-ring, 2px solid var(--accent))
		outline-offset: -3px
		border-radius: var(--border-radius, 8px)

	&:disabled
		opacity: var(--sl-disabled-opacity)
		cursor: not-allowed

	&[aria-expanded="true"] .chevron
		transform: rotate(180deg)

	@media (pointer: coarse)
		min-block-size: var(--sl-touch-target, 2.75rem)
		touch-action: manipulation

	@media (prefers-reduced-motion: no-preference)
		transition: background-color var(--sl-duration, 150ms) var(--sl-ease, ease-out)

.chevron
	display: flex
	flex: none
	inline-size: 1rem
	color: var(--hint-color)
	fill: currentColor

	@media (prefers-reduced-motion: no-preference)
		transition: transform calc(1.4 * var(--sl-duration, 150ms)) var(--sl-ease, ease-out)

.accordion-panel
	display: flow-root
	padding: max(.625rem, var(--spacing-f2)) max(.75rem, var(--spacing)) max(.75rem, var(--spacing))
	border-block-start: 1px solid var(--frost-border-color)
	overflow-wrap: anywhere

	> :global(:first-child)
		margin-block-start: 0

	> :global(:last-child)
		margin-block-end: 0

@media (forced-colors: active)
	.sl-accordion, .accordion-panel, .accordion-item + .accordion-item
		border-color: ButtonText
</style>

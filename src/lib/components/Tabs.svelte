<script lang="ts" generics="T extends string | number">
	import '../internal/panel-motion.css';
	import { panelMotion } from '../internal/panel-motion.ts';
	import type { Snippet } from 'svelte';

	type Tab = { label: string; value: T; disabled?: boolean };

	interface Props {
		tabs: Tab[];
		label?: string;
		value?: T;
		onchange?: (value: T) => void;
		/** Optional panel content for the active tab. */
		panel?: Snippet<[{ value: T }]>;
		class?: string;
	}

	const id = $props.id();
	let { tabs, label, value = $bindable(), onchange, panel, class: klass = '' }: Props = $props();
	let tablist = $state<HTMLDivElement>();
	let moreStart = $state(false);
	let moreEnd = $state(false);
	let indicator: HTMLElement | undefined;
	let previousIndicator: { left: number; width: number } | undefined;
	let resizeObserver: ResizeObserver | undefined;

	// Default to the first non-disabled tab.
	$effect(() => {
		if (value === undefined && tabs.length) {
			const first = tabs.find((t) => !t.disabled) ?? tabs[0];
			value = first.value;
		}
	});

	$effect(revealActiveTab);

	function activeIndex() {
		return tabs.findIndex((tab) => tab.value === value);
	}

	function updateEdges() {
		if (!tablist) return;
		const offset = Math.abs(tablist.scrollLeft);
		const limit = tablist.scrollWidth - tablist.clientWidth;
		moreStart = offset > 1;
		moreEnd = limit - offset > 1;
	}

	// Keep the full label clear of the overflow cues, without scrolling the page.
	function revealActiveTab() {
		if (!tablist) return;
		const tab = tablist.children[activeIndex()] as HTMLButtonElement | undefined;
		const width = tablist.clientWidth;
		if (tab && tablist.scrollWidth > width) {
			const inset = Math.min(16, Math.max(0, (width - tab.offsetWidth) / 2));
			const left = tab.offsetLeft - inset;
			const right = tab.offsetLeft + tab.offsetWidth + inset;
			if (left < tablist.scrollLeft) tablist.scrollLeft = left;
			else if (right > tablist.scrollLeft + width) tablist.scrollLeft = right - width;
		}
		updateEdges();
	}

	// Sample the moving line before Svelte replaces the selected tab's marker.
	$effect.pre(() => {
		void value;
		const bounds = indicator?.getBoundingClientRect();
		previousIndicator =
			bounds && tablist
				? { left: bounds.left + tablist.scrollLeft, width: bounds.width }
				: undefined;
	});

	function slide(node: HTMLElement) {
		indicator = node;
		if (tablist && previousIndicator?.width) {
			const { left, width } = node.getBoundingClientRect();
			const offset = previousIndicator.left - left - tablist.scrollLeft;
			if (width && (offset || width !== previousIndicator.width)) {
				node.style.setProperty('--_sl-tab-offset', `${offset}px`);
				node.style.setProperty('--_sl-tab-scale', String(previousIndicator.width / width));
				node.classList.add('sliding');
			}
		}
		return {
			destroy() {
				if (indicator === node) indicator = undefined;
			}
		};
	}

	function observeLayout(node: HTMLElement) {
		const observer = (resizeObserver ??= new ResizeObserver(revealActiveTab));
		observer.observe(node, { box: 'border-box' });
		return { destroy: () => observer.unobserve(node) };
	}

	function select(tab: Tab) {
		if (tab.disabled) return;
		value = tab.value;
		onchange?.(tab.value);
	}

	function onKeydown(e: KeyboardEvent, index: number) {
		let dir =
			e.key === 'ArrowRight' || e.key === 'Home'
				? 1
				: e.key === 'ArrowLeft' || e.key === 'End'
					? -1
					: 0;
		if (e.key === 'Home') index = -1;
		if (e.key === 'End') index = 0;
		if (!dir) return;
		if (e.key.startsWith('Arrow') && tablist?.matches(':dir(rtl)')) dir *= -1;
		e.preventDefault();
		const n = tabs.length;
		const buttons = (e.currentTarget as HTMLButtonElement).parentElement?.querySelectorAll(
			'button'
		);
		for (let step = 1; step <= n; step++) {
			const nextIndex = (index + dir * step + n) % n;
			const next = tabs[nextIndex];
			if (next && !next.disabled) {
				select(next);
				buttons?.[nextIndex]?.focus();
				break;
			}
		}
	}
</script>

<div class="sl-tabs {klass}">
	<div
		class="sl-tablist"
		class:more-start={moreStart}
		class:more-end={moreEnd}
		role="tablist"
		aria-label={label}
		bind:this={tablist}
		use:observeLayout
		onscroll={updateEdges}
	>
		{#each tabs as tab, i (tab.value)}
			<button
				type="button"
				class="sl-tab"
				class:active={value === tab.value}
				role="tab"
				id="{id}-{i}"
				aria-controls={panel ? id : undefined}
				aria-selected={value === tab.value}
				tabindex={value === tab.value ? 0 : -1}
				disabled={tab.disabled}
				onclick={() => select(tab)}
				onkeydown={(e) => onKeydown(e, i)}
				use:observeLayout
			>
				<span>{tab.label}</span>
				{#if value === tab.value}
					<span class="sl-tab-indicator" aria-hidden="true" use:slide></span>
				{/if}
			</button>
		{/each}
	</div>
	{#if panel && value !== undefined}
		<div
			class="sl-tabpanel sl-panel-motion"
			use:panelMotion={activeIndex()}
			role="tabpanel"
			{id}
			aria-labelledby="{id}-{activeIndex()}"
		>
			<div class="sl-panel-content">{@render panel({ value })}</div>
		</div>
	{/if}
</div>

<style lang="sass">
.sl-tabs
	display: flex
	flex-direction: column
	gap: var(--spacing)
	width: 100%

	.sl-tablist
		display: flex
		position: relative
		gap: var(--spacing-f2)
		border-bottom: 1px solid var(--tabs-border-color, var(--frost-border-color, rgba(127, 127, 127, 0.25)))
		// scroll the tab bar on narrow screens instead of clipping/wrapping tabs
		overflow-x: auto
		scrollbar-width: none
		overscroll-behavior-inline: contain

		@media (forced-colors: none)
			&.more-start
				--_tab-start: 16px

			&.more-end
				--_tab-end: 16px

			&:dir(rtl)
				--_tab-direction: to left

			&.more-start, &.more-end
				mask-image: linear-gradient(var(--_tab-direction, to right), transparent, black var(--_tab-start, 0px), black calc(100% - var(--_tab-end, 0px)), transparent)

	.sl-tablist::-webkit-scrollbar
		display: none

	.sl-tab-indicator
		border-bottom: 2px solid var(--tabs-indicator-color, var(--accent))
		transform-origin: left
		pointer-events: none

		@media (prefers-reduced-motion: no-preference)
			&:global(.sliding)
				animation: tab-slide var(--sl-duration, 150ms) ease-out

	@keyframes tab-slide
		from
			transform: translateX(var(--_sl-tab-offset)) scaleX(var(--_sl-tab-scale))
		to
			transform: none

	.sl-tab
		appearance: none
		background: none
		border: none
		font: inherit
		cursor: pointer
		color: var(--hint-color)
		display: grid
		grid-template: 1fr 2px / max-content
		justify-content: center
		align-items: center
		padding: 0 var(--spacing)

		// don't let tab labels squish/wrap when the bar scrolls
		flex: none
		white-space: nowrap
		border-radius: calc(var(--border-radius) / 2) calc(var(--border-radius) / 2) 0 0

		@media (prefers-reduced-motion: no-preference)
			transition: color var(--sl-duration, 150ms) var(--sl-ease, ease-out), background-color var(--sl-duration, 150ms) var(--sl-ease, ease-out)

		@media (pointer: coarse)
			min-height: var(--sl-touch-target)

		&:is(:hover, :focus-visible):not(:disabled)
			color: var(--text-color)
			background-color: color-mix(in srgb, var(--text-color) 6%, transparent)

		&:enabled:active
			background-color: var(--sl-pressed)

		&:focus-visible
			outline: 2px solid var(--tabs-indicator-color, var(--accent))
			outline-offset: -2px

		> :first-child
			padding-block: var(--spacing-f2)

		&.active
			color: var(--tabs-active-color, var(--accent))

		@media (forced-colors: active)
			&.active
				color: Highlight

				.sl-tab-indicator
					border-color: Highlight

		&:disabled
			opacity: var(--sl-disabled-opacity)
			cursor: not-allowed
</style>

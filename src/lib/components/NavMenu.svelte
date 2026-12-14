<script lang="ts">
	import '../internal/tooltip-colors.css';
	import { getLocale } from '../internal/locale.ts';
	import type { NavMenuItemType } from '../types.ts';
	import NavMenuItem from './NavMenuItem.svelte';
	import NavHamburgerIcon from './NavHamburgerIcon.svelte';

	interface Props {
		title?: string;
		/** Bind the navigation rail's expanded state. */
		expanded?: boolean;
		onexpand?: (expanded: boolean) => void;
		items?: Array<NavMenuItemType>;
		bottomItems?: Array<NavMenuItemType>;
		/** Current path used to derive each item's active state. */
		currentPath?: string | null;
		/** Framework-agnostic navigation hook forwarded to items (e.g. SvelteKit `goto`). */
		navigate?: (path: string) => void;
	}

	const i18n = getLocale();
	let {
		title = i18n.text('Menu'),
		expanded = $bindable(false),
		onexpand,
		items = [],
		bottomItems = [],
		currentPath = null,
		navigate
	}: Props = $props();
	function setExpanded(next: boolean) {
		if (next === expanded) return;
		expanded = next;
		onexpand?.(next);
	}
	let menu: HTMLElement;
	let tooltip = $state<HTMLDivElement>();
	let hovered = $state<HTMLElement>();
	let focused = $state<HTMLElement>();
	let dismissed = $state<HTMLElement>();
	let tooltipTarget = $derived(hovered ?? focused);
	let tooltipLabel = $derived(tooltipTarget?.dataset.navLabel ?? '');
	const tooltipId = $props.id();

	function visibleItems(group: NavMenuItemType[]) {
		return group
			.filter((item) => !item.hidden)
			.map((item) => ({
				item,
				active:
					typeof item.isActive === 'function'
						? item.isActive(currentPath ?? '')
						: (item.isActive ?? (!!item.path && currentPath === item.path))
			}));
	}

	let primary = $derived(visibleItems(items));
	let secondary = $derived(visibleItems(bottomItems));

	function menuItem(target: EventTarget | null) {
		return target instanceof Element
			? (target.closest<HTMLElement>('[data-nav-label]') ?? undefined)
			: undefined;
	}

	function pointerOver(event: PointerEvent) {
		if (event.pointerType === 'touch' || tooltip?.contains(event.target as Node)) return;
		const item = menuItem(event.target);
		if (item === hovered) return;
		hovered = item;
		dismissed = undefined;
	}

	function focusIn(event: FocusEvent) {
		const item = menuItem(event.target);
		focused = item?.matches(':focus-visible') ? item : undefined;
		if (focused) {
			hovered = undefined;
			dismissed = undefined;
		}
	}

	function positionTooltip() {
		if (!tooltip || !tooltipTarget || expanded || tooltipTarget === dismissed) return;
		const item = tooltipTarget.getBoundingClientRect();
		const group = tooltipTarget.closest('.menu-items-wrap')?.getBoundingClientRect();
		if (group && (item.bottom <= group.top || item.top >= group.bottom)) {
			dismissed = tooltipTarget;
			return;
		}

		const gap = menu.getBoundingClientRect().right - item.right;
		tooltip.style.setProperty('--tooltip-left', `${item.right}px`);
		tooltip.style.setProperty('--tooltip-gap', `${gap + 6}px`);
		tooltip.style.top = `${item.top + item.height / 2}px`;
	}

	function onEscape(event: KeyboardEvent) {
		if (event.key !== 'Escape' || event.defaultPrevented) return;
		if (expanded && menu.contains(event.target as Node)) {
			setExpanded(false);
			menu.querySelector('button')?.focus();
		} else if (tooltip?.matches(':popover-open')) dismissed = tooltipTarget;
	}

	function collapseOutside(event: PointerEvent) {
		if (event.pointerType === 'touch' && !menu.contains(event.target as Node)) setExpanded(false);
	}

	function onNavigate(path: string) {
		if (window.matchMedia('(pointer: coarse), (max-width: 40rem)').matches) setExpanded(false);
		navigate?.(path);
	}

	$effect(() => {
		const target = tooltipTarget;
		const bubble = tooltip;
		if (!bubble?.showPopover || !target || !tooltipLabel || expanded || target === dismissed)
			return;

		positionTooltip();
		if (target === dismissed) return;
		bubble.showPopover();
		target.setAttribute('aria-describedby', tooltipId);
		return () => {
			bubble.hidePopover();
			target.removeAttribute('aria-describedby');
		};
	});
</script>

{#snippet itemList(group: { item: NavMenuItemType; active: boolean }[])}
	{@const activeIndex = group.findIndex(({ active }) => active)}
	<div class="items-list" style:--active-index={Math.max(0, activeIndex)}>
		<span class="active-indicator" class:visible={activeIndex >= 0} aria-hidden="true"></span>
		{#each group as { item, active } (item.path ?? item.label)}
			<NavMenuItem
				label={item.label}
				icon={item.icon}
				disabled={item.disabled}
				path={item.path}
				isActive={active}
				navigate={navigate ? onNavigate : undefined}
				onclick={item.onclick ?? item.click}
			/>
		{/each}
	</div>
{/snippet}

<svelte:window
	onkeydown={onEscape}
	onpointerdown={expanded ? collapseOutside : undefined}
	onresize={tooltipTarget ? positionTooltip : undefined}
/>

<nav
	bind:this={menu}
	aria-label={title}
	class="menu-layout"
	class:expanded
	onpointerover={pointerOver}
	onpointerleave={() => {
		hovered = undefined;
	}}
	onfocusin={focusIn}
	onfocusout={() => {
		focused = undefined;
	}}
>
	<div class="menu-items-wrap" onscroll={tooltipTarget ? positionTooltip : undefined}>
		<NavMenuItem label={title} {expanded} onclick={() => setExpanded(!expanded)}>
			<NavHamburgerIcon {expanded} />
		</NavMenuItem>
		<div class="gap"></div>
		{@render itemList(primary)}
	</div>
	{@render itemList(secondary)}
	<!-- The top layer keeps the label outside the scrollable rail's clipping area. -->
	<div class="nav-tooltip" bind:this={tooltip} id={tooltipId} role="tooltip" popover="manual">
		<span>{tooltipLabel}</span>
	</div>
</nav>

<style lang="sass">
.menu-layout
	position: fixed
	// Above page content; dialogs (z-index 100) and top-layer popovers stay above it.
	z-index: var(--nav-menu-z-index, 50)
	left: var(--spacing-f2)
	top: var(--spacing-f2)
	display: grid
	grid-template-rows: 1fr auto
	height: calc(100vh - var(--spacing) * 2)
	// dvh tracks the visible viewport on mobile (browser chrome show/hide)
	height: calc(100dvh - var(--spacing) * 2)
	width: var(--nav-menu-size)
	max-width: calc(100vw - var(--spacing) - 2 * var(--nav-menu-spacing, var(--spacing-f2)))
	--_nav-label-opacity: 0
	--_nav-label-offset: -.375rem
	background-image: var(--nav-menu-background-image, none)
	transition: width calc(1.4 * var(--sl-duration, 150ms)) var(--sl-ease, ease-out), box-shadow var(--sl-duration, 150ms)
	box-shadow: var(--nav-menu-box-shadow, none)
	outline: 1px solid var(--frost-border-color)
	outline-offset: -1px
	overflow-x: hidden
	padding: var(--nav-menu-spacing, var(--spacing-f2))
	background-color: var(--nav-menu-background-color, var(--card-background-color))
	border-radius: var(--nav-menu-border-radius, var(--border-radius))
	border-top-left-radius: var(--nav-menu-border-radius-tl, var(--border-radius))
	border-bottom-left-radius: var(--nav-menu-border-radius-bl, var(--border-radius))
	border-top-right-radius: var(--nav-menu-border-radius-tr, var(--nav-menu-border-radius, var(--border-radius)))
	border-bottom-right-radius: var(--nav-menu-border-radius-br, var(--nav-menu-border-radius, var(--border-radius)))

	.menu-items-wrap
		overflow: auto
		overflow-x: hidden
		overscroll-behavior: contain

		.gap
			height: var(--nav-menu-spacing, var(--spacing-f2))

	.items-list
		position: relative
		display: grid
		grid-auto-rows: var(--nav-menu-item-height)
		overflow-x: hidden
		row-gap: var(--nav-menu-spacing, var(--spacing-f2))
		--nav-item-indicator-content: none

	.active-indicator
		position: absolute
		z-index: 1
		inset-inline-start: 1px
		top: calc(var(--nav-menu-item-height) * .29)
		height: calc(var(--nav-menu-item-height) * .42)
		width: 2px
		border-radius: 2px
		background-color: var(--accent)
		pointer-events: none
		opacity: 0
		translate: 0 calc(var(--active-index) * (var(--nav-menu-item-height) + var(--nav-menu-spacing, var(--spacing-f2))))
		transition: translate var(--sl-duration, .2s) var(--sl-ease, ease-in-out), opacity var(--sl-duration, .2s)

		&.visible
			opacity: 1

	&.expanded
		--_nav-label-opacity: 1
		--_nav-label-offset: 0px
		width: var(--nav-menu-expanded-size, 200px)
		box-shadow: var(--nav-menu-expanded-shadow, var(--menu-box-shadow))

.nav-tooltip
	display: none
	position: fixed
	inset: auto
	left: var(--tooltip-left)
	translate: 0 -50%
	margin: 0
	border: 0
	padding: 0
	// This transparent padding connects the trigger to the hoverable label.
	padding-left: var(--tooltip-gap)
	background: transparent
	color: var(--tooltip-text-color, #f8fafc)
	max-width: min(var(--tooltip-max-width, 18rem), calc(100vw - var(--tooltip-left) - 6px))

	&:popover-open
		display: block

	span
		display: block
		padding: .35em .6em
		box-shadow: var(--tooltip-shadow, var(--menu-box-shadow))
		border-radius: calc(var(--border-radius) / 2)
		background: var(--tooltip-background-color, #1e293b)
		font-size: .8rem
		line-height: 1.3
		overflow-wrap: anywhere

@media (prefers-reduced-motion: reduce)
	.menu-layout, .menu-layout .active-indicator
		transition: none
</style>

<script lang="ts">
	import '../internal/tooltip-colors.css';
	import type { Snippet } from 'svelte';

	import {
		observePosition,
		positionTooltip,
		viewportBounds,
		type Placement
	} from '../internal/position.ts';

	interface Props {
		text: string;
		placement?: Placement;
		children: Snippet;
		class?: string;
	}

	const HOVER_DELAY = 350;
	const triggerSelector =
		'button, a[href], input:not([type="hidden"]), select, textarea, summary, [tabindex], [contenteditable]:not([contenteditable="false"])';

	let { text, placement = 'top', children, class: klass = '' }: Props = $props();
	const id = $props.id();
	let wrapper: HTMLSpanElement;
	let bubble: HTMLSpanElement;
	let passive = $state(false);
	let hovered = $state(false);
	let hoverReady = $state(false);
	let focused = $state<HTMLElement>();
	let dismissed = $state(false);
	let actualPlacement = $state<Placement>();
	let offscreen = $state(false);
	let hoverTimer: ReturnType<typeof setTimeout>;
	const open = $derived(!!text && !dismissed && (hoverReady || !!focused));

	function pointerEnter(event: PointerEvent) {
		if (event.pointerType === 'touch') return;
		hovered = true;
		dismissed = false;
		if (focused) hoverReady = true;
		else hoverTimer = setTimeout(() => (hoverReady = true), HOVER_DELAY);
	}

	function pointerLeave() {
		clearTimeout(hoverTimer);
		hovered = false;
		hoverReady = false;
	}

	function focusIn(event: FocusEvent) {
		const target = event.target;
		if (
			!(target instanceof HTMLElement) ||
			!target.matches(':focus-visible') ||
			target.closest('.sl-tooltip') !== wrapper
		)
			return;
		focused = target;
		dismissed = false;
		if (hovered) hoverReady = true;
	}

	function position() {
		const anchor = (focused ?? wrapper).getBoundingClientRect();
		const bounds = viewportBounds(bubble);
		bubble.style.setProperty('--_tooltip-width', bounds.px(bounds.width));
		bubble.style.setProperty('--_tooltip-height', bounds.px(bounds.height));
		actualPlacement = positionTooltip(bubble, anchor, bounds, placement, 6);
		offscreen =
			anchor.bottom <= bounds.top - 8 ||
			anchor.top >= bounds.bottom + 8 ||
			anchor.right <= bounds.left - 8 ||
			anchor.left >= bounds.right + 8;
	}

	$effect(() => {
		if (!text) return;
		let described: HTMLElement[] = [];
		const descriptions = (target: HTMLElement) =>
			target.getAttribute('aria-describedby')?.trim().split(/\s+/).filter(Boolean) ?? [];
		function removeDescription(target: HTMLElement) {
			const remaining = descriptions(target).filter((value) => value !== id);
			if (remaining.length) target.setAttribute('aria-describedby', remaining.join(' '));
			else target.removeAttribute('aria-describedby');
		}
		function updateTriggers() {
			const targets = Array.from(wrapper.querySelectorAll<HTMLElement>(triggerSelector)).filter(
				(target) =>
					target.closest('.sl-tooltip') === wrapper &&
					!bubble.contains(target) &&
					!target.matches(':disabled') &&
					!target.closest('[hidden], [inert]')
			);
			passive = !targets.some((target) => target.tabIndex >= 0 || target.isContentEditable);
			described = described.filter((target) => {
				if (targets.includes(target)) return true;
				removeDescription(target);
				return false;
			});
			for (const target of targets) {
				const refs = descriptions(target);
				if (refs.includes(id)) continue;
				target.setAttribute('aria-describedby', [...refs, id].join(' '));
				if (!described.includes(target)) described.push(target);
			}
		}
		updateTriggers();
		const observer = new MutationObserver(updateTriggers);
		observer.observe(wrapper, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: [
				'aria-describedby',
				'contenteditable',
				'disabled',
				'hidden',
				'href',
				'inert',
				'tabindex',
				'type'
			]
		});
		return () => {
			observer.disconnect();
			for (const target of described) removeDescription(target);
		};
	});

	$effect(() => {
		if (!hovered && !focused) return;
		function escape(event: KeyboardEvent) {
			if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
			if (open) event.preventDefault();
			clearTimeout(hoverTimer);
			dismissed = true;
		}
		window.addEventListener('keydown', escape);
		return () => window.removeEventListener('keydown', escape);
	});

	$effect(() => {
		if (!open) return;
		bubble.showPopover?.();
		const stop = observePosition(wrapper, bubble, position);
		return () => {
			stop();
			if (bubble.hidePopover && bubble.matches(':popover-open')) bubble.hidePopover();
		};
	});

	$effect(() => {
		if (open) position();
	});
	$effect(() => () => clearTimeout(hoverTimer));
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex (Give passive triggers a keyboard focus target.) -->
<span
	bind:this={wrapper}
	class="sl-tooltip {placement} {klass}"
	role={passive && text ? 'group' : undefined}
	tabindex={passive && text ? 0 : undefined}
	aria-describedby={passive && text ? id : undefined}
	onpointerenter={pointerEnter}
	onpointerleave={pointerLeave}
	onfocusin={focusIn}
	onfocusout={() => (focused = undefined)}
>
	{@render children()}
	<span
		class="sl-tooltip-bubble"
		bind:this={bubble}
		{id}
		role="tooltip"
		popover="manual"
		data-open={open ? '' : undefined}
		data-offscreen={offscreen ? '' : undefined}
		data-placement={actualPlacement}
	>
		<span tabindex="-1">{text}</span>
	</span>
</span>

<style lang="sass">
.sl-tooltip
	position: relative
	display: inline-flex

	&:focus-visible
		outline: var(--sl-focus-ring, 2px solid var(--accent))
		outline-offset: 2px
		border-radius: var(--border-radius)

.sl-tooltip-bubble
	display: none
	position: fixed
	z-index: 50
	inset: auto
	margin: 0
	border: 0
	padding: 0
	background: transparent
	box-sizing: border-box
	width: max-content
	max-width: min(var(--tooltip-max-width, 18rem), var(--_tooltip-width, calc(100vw - 16px)))
	max-height: var(--_tooltip-height, calc(100vh - 16px))
	overflow: visible
	color: var(--tooltip-text-color, #f8fafc)
	font-size: 0.8rem
	line-height: 1.3

	&[data-open]
		display: block

	&[data-offscreen]
		visibility: hidden

	> span
		display: block
		max-height: inherit
		overflow: auto
		overflow-wrap: anywhere
		padding: 0.35em 0.6em
		border-radius: calc(var(--border-radius) / 2)
		background-color: var(--tooltip-background-color, #1e293b)
		box-shadow: var(--tooltip-shadow, var(--menu-box-shadow))

	// The gap is part of the hover target, including when the bubble flips.
	&::before
		content: ''
		position: absolute

	&[data-placement='top']::before
		inset: 100% 0 -6px
	&[data-placement='bottom']::before
		inset: -6px 0 100%
	&[data-placement='left']::before
		inset: 0 -6px 0 100%
	&[data-placement='right']::before
		inset: 0 100% 0 -6px

	@media (prefers-reduced-motion: no-preference)
		&[data-open] > span
			animation: reveal var(--sl-duration, 120ms) var(--sl-ease, ease)

@keyframes reveal
	from
		opacity: 0
</style>

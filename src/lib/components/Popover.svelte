<script lang="ts">
	import { getContext, setContext, untrack, type Snippet } from 'svelte';
	import {
		containsLayerTarget,
		isTopLayer,
		layerContext,
		mountLayer,
		mountModal,
		restoreLayerFocus,
		unmountLayer
	} from '../internal/modal-stack.ts';
	import {
		afterFade,
		isVertical,
		watchDismissal,
		observePosition,
		positionPopover,
		viewportBounds,
		type Alignment,
		type Placement
	} from '../internal/position.ts';
	import { observeVisualViewport, outsideSheet, swipeToDismiss } from '../internal/sheet.ts';

	interface Props {
		open?: boolean;
		/** A name for the floating content, announced on open. */
		label: string;
		/** External anchor when no trigger snippet is supplied. */
		anchor?: HTMLElement;
		/** Screen position for a context menu. */
		point?: { x: number; y: number };
		placement?: Placement;
		align?: Alignment;
		gap?: number;
		/** Use a modal bottom sheet on narrow screens. */
		sheet?: boolean;
		role?: 'dialog' | 'menu';
		autofocus?: boolean;
		class?: string;
		style?: string;
		onclose?: () => void;
		trigger?: Snippet<[{ toggle: () => void; open: boolean; id: string }]>;
		children: Snippet<[{ close: () => void }]>;
	}

	const id = $props.id();
	let {
		open = $bindable(false),
		label,
		anchor,
		point,
		placement = 'bottom',
		align = 'start',
		gap = 6,
		sheet = false,
		role = 'dialog',
		autofocus = true,
		class: klass = '',
		style,
		onclose,
		trigger,
		children
	}: Props = $props();
	let owner = $state<HTMLDivElement>();
	let panel = $state<HTMLElement>();
	let modal = $state(false);
	let mounted = $state(false);
	let active = $state(false);
	let shown = false;
	let pendingFocus: (() => void) | undefined;
	const outerLayer = getContext<(() => boolean) | undefined>(layerContext);
	setContext(layerContext, () => active);

	$effect.pre(() => {
		if (!sheet) {
			modal = false;
			return;
		}
		if (!open && !mounted) return;
		const media = matchMedia('(max-width: 600px)');
		const sync = () => (modal = media.matches);
		sync();
		media.addEventListener('change', sync);
		return () => media.removeEventListener('change', sync);
	});

	$effect.pre(() => {
		if (!panel) return;
		panel.id = id;
		if (label == null) panel.removeAttribute('aria-label');
		else panel.setAttribute('aria-label', label);
		if (!(panel instanceof HTMLDialogElement)) panel.setAttribute('role', role);
	});

	$effect.pre(() => {
		if (panel) panel.style.cssText = style ?? '';
	});

	function close() {
		open = false;
	}
	function toggle() {
		open = !open;
	}

	function layout(node: HTMLElement, target: HTMLElement) {
		const bounds = viewportBounds(node);
		const rect = point ? new DOMRect(point.x, point.y, 0, 0) : target.getBoundingClientRect();
		const rtl =
			align !== 'center' && isVertical(placement) && getComputedStyle(target).direction === 'rtl';
		const side = positionPopover(node, rect, bounds, placement, gap, align, rtl);
		if (node.dataset.side !== side) node.dataset.side = side;
	}

	$effect(() => {
		if (!open) {
			// A bound open prop can still reflect its previous value during effect cleanup.
			if (pendingFocus) untrack(pendingFocus);
			pendingFocus = undefined;
			if (shown) {
				shown = false;
				untrack(() => onclose?.());
			}
			if (panel)
				return afterFade(panel, () => {
					if (!open) mounted = false;
				});
			return;
		}
		if (outerLayer?.() === false) return;
		pendingFocus = undefined;
		mounted = true;
		const node = panel;
		const target = anchor ?? owner;
		if (!node || !target) return;
		const deactivate = untrack(() => activate(node, target));
		active = true;
		return () => {
			active = false;
			deactivate();
		};
	});

	function activate(node: HTMLElement, target: HTMLElement) {
		shown = true;
		const document = node.ownerDocument;
		const active = document.activeElement;
		const trigger =
			active instanceof HTMLElement && target.contains(active)
				? active
				: (target.querySelector<HTMLElement>('button,input,[tabindex]') ?? target);
		let deactivate: () => void;

		if (node instanceof HTMLDialogElement) {
			const controller = new AbortController();
			const { signal } = controller;
			let backdropPressed = false;
			const backdrop = (event: MouseEvent) =>
				event.target === node && isTopLayer(node) && outsideSheet(node, event);
			node.addEventListener(
				'pointerdown',
				(event) => {
					backdropPressed = backdrop(event);
				},
				{ signal }
			);
			node.addEventListener('pointercancel', () => (backdropPressed = false), { signal });
			node.addEventListener(
				'cancel',
				(event) => {
					event.preventDefault();
					if (isTopLayer(node)) close();
				},
				{ signal }
			);
			node.addEventListener(
				'close',
				() => {
					if (!node.open && open) close();
				},
				{ signal }
			);
			node.addEventListener(
				'click',
				(event) => {
					if (backdropPressed && backdrop(event)) close();
					backdropPressed = false;
				},
				{ signal }
			);
			const unmount = mountModal(node, close, target, trigger);
			const stopViewport = observeVisualViewport(node);
			const stopSwipe = swipeToDismiss(node, node, () => true, close);
			deactivate = () => {
				controller.abort();
				stopSwipe();
				stopViewport?.();
				unmount();
			};
		} else {
			const layer = mountLayer(node, target, () => {
				node.hidePopover?.();
				close();
			});
			node.showPopover?.();
			let outsideEvent: string | undefined;
			const outside = (event: Event) => {
				const item = event.target;
				if (!open || !(item instanceof Node) || containsLayerTarget(layer, item)) return;
				outsideEvent = event.type;
				close();
			};
			const escape = (event: KeyboardEvent) => {
				if (
					event.key !== 'Escape' ||
					event.defaultPrevented ||
					event.isComposing ||
					!isTopLayer(node)
				)
					return;
				event.preventDefault();
				close();
			};
			const stopDismissal = watchDismissal(outside, escape);
			const restore = () => restoreLayerFocus(node, trigger);
			deactivate = () => {
				stopDismissal();
				if (!unmountLayer(layer) || outsideEvent === 'focusin') return;
				pendingFocus = outsideEvent
					? () => {
							// Let the browser focus a clicked control before restoring focus from a blank area.
							requestAnimationFrame(() => {
								if (!open && document.activeElement === document.body) restore();
							});
						}
					: restore;
			};
		}
		if (autofocus)
			(node.querySelector<HTMLElement>('[autofocus],[data-autofocus]') ?? node).focus({
				preventScroll: true
			});
		return deactivate;
	}

	$effect(() => {
		const node = panel;
		if (!open || !node || node instanceof HTMLDialogElement) return;
		const target = anchor ?? owner;
		if (!target) return;
		// A new inline style replaces the placement properties written by layout.
		void style;
		const update = () => layout(node, target);
		update();
		return observePosition(target, node, () => untrack(update));
	});
</script>

{#if trigger}
	<div class="sl-popover-anchor" bind:this={owner}>
		{@render trigger({ toggle, open, id })}
	</div>
{/if}
{#if mounted}
	{#if modal}
		<dialog bind:this={panel} class="sl-popover sheet {klass}">
			{@render children({ close })}
		</dialog>
	{:else}
		<div bind:this={panel} tabindex="-1" popover="manual" inert={!open} class="sl-popover {klass}">
			{@render children({ close })}
		</div>
	{/if}
{/if}

<style lang="sass">
.sl-popover-anchor
	min-width: 0

.sl-popover
	--_offset: 0 -4px
	--_duration: calc(var(--sl-exit, 1) * var(--sl-duration, 150ms))
	--_ease: var(--sl-ease, ease-out)
	position: fixed
	inset: auto
	z-index: 80
	box-sizing: border-box
	width: max-content
	max-width: calc(100dvw - 1rem)
	max-height: calc(100dvh - 1rem)
	margin: 0
	padding: var(--popover-padding, .875rem)
	overflow: auto
	overscroll-behavior: contain
	color: var(--text-color)
	background: var(--sl-raised)
	border: 1px solid var(--sl-border)
	border-radius: calc(var(--border-radius) * 1.5)
	box-shadow: var(--sl-elevation-2)
	outline: none

	&:global([data-side="top"])
		--_offset: 0 4px
	&:global([data-side="left"])
		--_offset: 4px 0
	&:global([data-side="right"])
		--_offset: -4px 0

	&.sheet
		inset: auto var(--_viewport-right, 0px) var(--_viewport-bottom, 0px) var(--_viewport-left, 0px)
		max-width: none
		max-height: calc(var(--_viewport-height, 100dvh) - 1rem)
		width: auto
		padding-bottom: calc(var(--popover-padding, .875rem) + env(safe-area-inset-bottom))
		border-radius: calc(var(--border-radius) * 2) calc(var(--border-radius) * 2) 0 0
		box-shadow: var(--sl-elevation-3)
		--_offset: 0 100%
		--_enter-offset: 0 1.25rem

		&::backdrop
			background: var(--dialog-background-color, #0008)

	&:global([data-sheet-dragging])
		--_sheet-translate-duration: 0s
		translate: 0 var(--_sheet-drag, 0px)

	@media (prefers-reduced-motion: no-preference)
		opacity: 0
		translate: var(--_offset)
		transition: opacity var(--_duration) var(--_ease), translate var(--_sheet-translate-duration, var(--_duration)) var(--_ease), display var(--_duration) allow-discrete, overlay var(--_duration) allow-discrete

		&:is([popover]:not([inert]), [open])
			--_duration: calc(var(--sl-enter, 1.35) * var(--sl-duration, 150ms))
			opacity: 1
			translate: 0 var(--_sheet-drag, 0px)

			@starting-style
				opacity: 0
				translate: var(--_enter-offset, var(--_offset))

		&.sheet
			&::backdrop
				opacity: 0
				transition: opacity var(--_duration) var(--_ease), display var(--_duration) allow-discrete, overlay var(--_duration) allow-discrete

			&[open]::backdrop
				opacity: 1

				@starting-style
					opacity: 0

	&.sheet:not([open]), &.sheet:not([open])::backdrop
		pointer-events: none
</style>

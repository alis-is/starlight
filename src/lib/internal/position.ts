export type Placement = 'top' | 'right' | 'bottom' | 'left';
export type Alignment = 'start' | 'center' | 'end';
const edge = 8;
const opposite: Record<Placement, Placement> = {
	top: 'bottom',
	bottom: 'top',
	left: 'right',
	right: 'left'
};
export const isVertical = (side: Placement) => side === 'top' || side === 'bottom';

// Older WebKit exposes zoom on the root without Element.currentCSSZoom.
export function cssZoom(panel: Element) {
	return panel.currentCSSZoom || parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
}

/** Coordinates are relative to the layout viewport, including when zoomed or a keyboard is open. */
export function viewportBounds(panel: Element) {
	// DOMRects are viewport pixels. Fixed-position styles use the panel's local CSS pixels.
	const zoom = cssZoom(panel);
	const px = (value: number) => value / zoom + 'px';
	const viewport = window.visualViewport;
	const left = (viewport?.offsetLeft ?? 0) + edge;
	const top = (viewport?.offsetTop ?? 0) + edge;
	const width = Math.max(0, (viewport?.width ?? document.documentElement.clientWidth) - 2 * edge);
	const height = Math.max(
		0,
		(viewport?.height ?? document.documentElement.clientHeight) - 2 * edge
	);
	return { zoom, px, left, top, width, height, right: left + width, bottom: top + height };
}

export function verticalSpace(
	anchor: DOMRect,
	bounds: ReturnType<typeof viewportBounds>,
	gap: number
) {
	return { top: anchor.top - bounds.top - gap, bottom: bounds.bottom - anchor.bottom - gap };
}

export function place(
	panel: HTMLElement,
	bounds: ReturnType<typeof viewportBounds>,
	x: number,
	y: number,
	width: number,
	height: number
) {
	panel.style.left = bounds.px(Math.max(bounds.left, Math.min(x, bounds.right - width)));
	panel.style.top = bounds.px(Math.max(bounds.top, Math.min(y, bounds.bottom - height)));
}

function sideSpace(anchor: DOMRect, bounds: ReturnType<typeof viewportBounds>, gap: number) {
	return {
		...verticalSpace(anchor, bounds, gap),
		left: anchor.left - bounds.left - gap,
		right: bounds.right - anchor.right - gap
	};
}

export function positionPopover(
	panel: HTMLElement,
	anchor: DOMRect,
	bounds: ReturnType<typeof viewportBounds>,
	preferred: Placement,
	gap: number,
	align: Alignment,
	rtl: boolean
) {
	const spaces = sideSpace(anchor, bounds, gap);
	const reverse = opposite[preferred];
	const vertical = isVertical(preferred);
	// A clipped panel chooses the larger side without lifting and reapplying its height limit.
	const cap = vertical
		? Math.min(bounds.height, Math.max(0, spaces.top, spaces.bottom))
		: bounds.height;
	panel.style.maxHeight = bounds.px(cap);
	panel.style.maxWidth = bounds.px(bounds.width);
	const { width, height } = panel.getBoundingClientRect();
	const available = spaces[preferred];
	const side =
		available < (vertical ? height : width) && available < spaces[reverse] ? reverse : preferred;
	const visible = vertical ? Math.min(Math.max(0, spaces[side]), height) : height;
	const fraction = align === 'center' ? 0.5 : Number((align === 'end') !== rtl);
	return alignPanel(panel, anchor, bounds, side, gap, width, visible, fraction);
}

/** Tooltips can move to an adjacent edge when both preferred edges are too small. */
export function positionTooltip(
	panel: HTMLElement,
	anchor: DOMRect,
	bounds: ReturnType<typeof viewportBounds>,
	preferred: Placement,
	gap: number
) {
	const spaces = sideSpace(anchor, bounds, gap);
	const { width, height } = panel.getBoundingClientRect();
	const free = (side: Placement) => spaces[side] - (isVertical(side) ? height : width);
	const sides = [preferred, opposite[preferred]];
	if (isVertical(preferred)) sides.push('right', 'left');
	else sides.push('top', 'bottom');
	const side =
		sides.find((s) => free(s) >= 0) ?? sides.reduce((best, s) => (free(s) > free(best) ? s : best));
	return alignPanel(panel, anchor, bounds, side, gap, width, height, 0.5);
}

function alignPanel(
	panel: HTMLElement,
	anchor: DOMRect,
	bounds: ReturnType<typeof viewportBounds>,
	side: Placement,
	gap: number,
	width: number,
	height: number,
	fraction: number
) {
	const onVerticalSide = isVertical(side);
	const x = onVerticalSide
		? anchor.left + (anchor.width - width) * fraction
		: side === 'left'
			? anchor.left - gap - width
			: anchor.right + gap;
	const y = onVerticalSide
		? side === 'top'
			? anchor.top - gap - height
			: anchor.bottom + gap
		: anchor.top + (anchor.height - height) * fraction;
	place(panel, bounds, x, y, width, height);
	return side;
}

/** One layout update per frame. Ignore scroll inside the floating surface itself. */
export function observePosition(
	anchor: Element,
	panel: HTMLElement,
	update: () => void,
	observePanel = true
) {
	let frame = 0;
	const controller = new AbortController();
	const { signal } = controller;
	// Only track ancestor movement for the lifetime of an active transition.
	const layer = anchor.closest('dialog,[popover]');
	const travel: Promise<Animation>[] = [];
	for (let node: Element | null = layer && anchor; node; node = node.parentElement) {
		for (const animation of node.getAnimations()) {
			if (/^(translate|transform|scale)$/.test((animation as CSSTransition).transitionProperty))
				travel.push(animation.finished);
		}
		if (node === layer) break;
	}
	function schedule(event?: Event) {
		if (frame || (event?.target instanceof Node && panel.contains(event.target))) return;
		frame = requestAnimationFrame(() => {
			frame = 0;
			update();
			if (travel.length) schedule();
		});
	}
	if (travel.length) {
		void Promise.allSettled(travel).then(() => {
			travel.length = 0;
		});
		schedule();
	}
	const observer = new ResizeObserver(() => schedule());
	observer.observe(anchor);
	if (observePanel) observer.observe(panel);
	window.addEventListener('resize', schedule, { signal });
	window.addEventListener('scroll', schedule, { signal, capture: true, passive: true });
	const viewport = window.visualViewport;
	viewport?.addEventListener('resize', schedule, { signal });
	viewport?.addEventListener('scroll', schedule, { signal });
	return () => {
		observer.disconnect();
		cancelAnimationFrame(frame);
		controller.abort();
	};
}

/** A reopened panel invalidates the pending removal, even if its transition was cancelled. */
export function afterFade(panel: HTMLElement, remove: () => void) {
	const fade = panel
		.getAnimations()
		.find((animation) => (animation as CSSTransition).transitionProperty === 'opacity');
	if (!fade) return remove();
	let cancelled = false;
	const finish = () => {
		if (!cancelled) remove();
	};
	void fade.finished.then(finish, finish);
	return () => {
		cancelled = true;
	};
}

/** Share pointer and focus capture while allowing different keyboard propagation rules. */
export function watchDismissal(
	outside: (event: Event) => void,
	key: (event: KeyboardEvent) => void,
	capture = false
) {
	const controller = new AbortController();
	const { signal } = controller;
	document.addEventListener('pointerdown', outside, { signal, capture: true });
	document.addEventListener('focusin', outside, { signal, capture: true });
	document.addEventListener('keydown', key, { signal, capture });
	return () => controller.abort();
}

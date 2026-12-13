import { cssZoom } from './position.ts';
import { isTopLayer, onLayerCover } from './modal-stack.ts';

/** Fit a fixed top-layer surface to the visible area when a mobile keyboard opens. */
export function observeVisualViewport(surface: HTMLElement) {
	const root = surface.ownerDocument.documentElement;
	const view = surface.ownerDocument.defaultView;
	const viewport = view?.visualViewport;
	if (!view || !viewport) return;
	let frame = 0;

	function fit() {
		frame = 0;
		const { offsetTop, offsetLeft, width, height } = viewport!;
		if (!width || !height) return;
		const zoom = cssZoom(surface);
		for (const [edge, inset] of Object.entries({
			width,
			height,
			top: offsetTop,
			left: offsetLeft,
			right: Math.max(0, root.clientWidth - offsetLeft - width),
			bottom: Math.max(0, root.clientHeight - offsetTop - height)
		})) {
			surface.style.setProperty('--_viewport-' + edge, inset / zoom + 'px');
		}
		if (isTopLayer(surface)) revealFocus(surface, viewport!);
	}

	function schedule() {
		if (!frame) frame = view!.requestAnimationFrame(fit);
	}

	fit();
	viewport.addEventListener('resize', schedule);
	viewport.addEventListener('scroll', schedule);
	return () => {
		view.cancelAnimationFrame(frame);
		viewport.removeEventListener('resize', schedule);
		viewport.removeEventListener('scroll', schedule);
	};
}

function revealFocus(surface: HTMLElement, viewport: VisualViewport) {
	const active = surface.ownerDocument.activeElement;
	if (!(active instanceof HTMLElement) || !surface.contains(active)) return;
	for (
		let scroll = active.parentElement;
		scroll && surface.contains(scroll);
		scroll = scroll.parentElement
	) {
		if (scroll.scrollHeight <= scroll.clientHeight || !canScroll(scroll)) continue;
		const { top, bottom } = active.getBoundingClientRect();
		const bounds = scroll.getBoundingClientRect();
		const origin = bounds.top + scroll.clientTop;
		const start = Math.max(origin, viewport.offsetTop);
		const end = Math.min(origin + scroll.clientHeight, viewport.offsetTop + viewport.height);
		if (top < start && bottom > end) continue;
		const delta = top < start ? top - start : bottom > end ? bottom - end : 0;
		if (delta) scroll.scrollBy({ top: delta, behavior: 'instant' });
	}
}

function canScroll(node: Element) {
	return /auto|scroll/.test(getComputedStyle(node).overflowY);
}

export function outsideSheet(sheet: HTMLElement, { clientX, clientY }: MouseEvent | Touch) {
	const { top, bottom, left, right } = sheet.getBoundingClientRect();
	return clientY < top || clientY > bottom || clientX < left || clientX > right;
}

/** Leave scrolling to the browser unless the first movement pulls down from the top. */
export function swipeToDismiss(
	sheet: HTMLElement,
	surface: HTMLElement,
	enabled: () => boolean,
	dismiss: () => void
) {
	let gesture: { touch: Touch; time: number; offset?: number } | undefined;
	const view = surface.ownerDocument.defaultView;

	function reset() {
		if (gesture?.offset !== undefined) {
			sheet.removeAttribute('data-sheet-dragging');
			sheet.style.removeProperty('--_sheet-drag');
		}
		gesture = undefined;
	}

	function start(event: TouchEvent) {
		reset();
		if (event.touches.length !== 1 || !canDrag() || !(event.target instanceof Element)) return;
		const target = event.target;
		if (target.closest('input, textarea, select, [contenteditable], [role="slider"]')) return;
		const touch = event.touches[0];
		if (target === sheet && outsideSheet(sheet, touch)) return;
		for (let item: Element | null = target; item; item = item.parentElement) {
			if (item.scrollTop > 1 && canScroll(item)) return;
			if (item === sheet) break;
		}
		gesture = { touch, time: event.timeStamp };
	}

	function canDrag() {
		return isTopLayer(surface) && enabled();
	}

	function move(event: TouchEvent) {
		if (!gesture) return;
		const touch = event.touches[0];
		if (
			event.touches.length !== 1 ||
			touch.identifier !== gesture.touch.identifier ||
			!event.cancelable ||
			!canDrag()
		) {
			reset();
			return;
		}
		const y = touch.clientY - gesture.touch.clientY;
		if (gesture.offset === undefined) {
			const x = Math.abs(touch.clientX - gesture.touch.clientX);
			if (Math.max(x, Math.abs(y)) < 3) return;
			if (y < x * 1.15 || y <= 0) {
				reset();
				return;
			}
			// A new pull can start while an earlier one is settling.
			gesture.offset = parseFloat(getComputedStyle(sheet).translate.split(' ')[1]) || 0;
			sheet.setAttribute('data-sheet-dragging', '');
		}
		event.preventDefault();
		// As the sheet moves away, each additional pixel of pull moves it a little less.
		const pull = Math.max(0, y);
		sheet.style.setProperty('--_sheet-drag', gesture.offset + 150 * Math.log1p(pull / 150) + 'px');
	}

	function end(event: TouchEvent) {
		if (gesture?.offset === undefined || !canDrag()) {
			reset();
			return;
		}
		const touch = Array.from(event.changedTouches).find(
			({ identifier }) => identifier === gesture?.touch.identifier
		);
		if (!touch) return;
		const distance = touch.clientY - gesture.touch.clientY;
		const speed = distance / Math.max(1, event.timeStamp - gesture.time);
		const threshold = Math.min(115, Math.max(60, sheet.offsetHeight * 0.26));
		reset();
		if (distance > threshold || (distance > 42 && speed > 0.65)) dismiss();
	}

	function interrupt(event: TouchEvent) {
		if (event.touches.length > 1) reset();
	}

	const stopCover = onLayerCover(surface, reset);
	const controller = new AbortController();
	const { signal } = controller;
	view?.addEventListener('blur', reset, { signal });
	view?.visualViewport?.addEventListener('resize', reset, { signal });
	if (surface !== sheet)
		surface.addEventListener('touchstart', interrupt, { signal, passive: true, capture: true });
	sheet.addEventListener('touchstart', start, { signal, passive: true });
	sheet.addEventListener('touchmove', move, { signal, passive: false });
	sheet.addEventListener('touchend', end, { signal, passive: true });
	sheet.addEventListener('touchcancel', reset, { signal });
	return () => {
		reset();
		stopCover?.();
		controller.abort();
	};
}

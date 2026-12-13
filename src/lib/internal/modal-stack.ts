interface Layer {
	surface: HTMLElement;
	anchor: Element | null;
	stack: Layer[];
	parent?: Layer;
	forceClose: () => void;
	onCover?: () => void;
}

const stacks = new WeakMap<Document, Layer[]>();
export const layerContext = Symbol('Starlight layer');

export function isTopLayer(surface: HTMLElement) {
	return stacks.get(surface.ownerDocument)?.at(-1)?.surface === surface;
}

export function onLayerCover(surface: HTMLElement, callback: () => void) {
	const layer = stacks.get(surface.ownerDocument)?.find((item) => item.surface === surface);
	if (!layer) return;
	layer.onCover = callback;
	return () => {
		layer.onCover = undefined;
	};
}

export function isTopModal(dialog: HTMLDialogElement) {
	return (
		stacks
			.get(dialog.ownerDocument)
			?.findLast(({ surface }) => surface instanceof HTMLDialogElement && surface.open)?.surface ===
		dialog
	);
}

export function containsLayerTarget(layer: Layer, target: Node) {
	return (
		contains(layer, target) ||
		layer.stack.some((child) => belongsTo(child, layer) && contains(child, target))
	);
}

function contains(layer: Layer, target: Node) {
	return layer.surface.contains(target) || layer.anchor?.contains(target);
}

export function mountLayer(surface: HTMLElement, anchor: Element | null, forceClose: () => void) {
	const document = surface.ownerDocument;
	const stack = stacks.get(document) ?? [];
	stacks.set(document, stack);
	const parent = stack.findLast(
		(layer) => layer.surface.contains(surface) || layer.surface.contains(anchor)
	);
	const layer = { surface, anchor, stack, parent, forceClose };
	stack.at(-1)?.onCover?.();
	stack.push(layer);

	return layer;
}

export function unmountLayer(layer: Layer) {
	const { stack } = layer;
	const index = stack.indexOf(layer);
	if (index < 0) return false;
	for (let i = stack.length - 1; i > index; i--) {
		const child = stack[i];
		if (!belongsTo(child, layer)) continue;
		stack.splice(i, 1);
		// Remove native modality before resuming focus on the underlying layer.
		if (child.surface instanceof HTMLDialogElement) child.surface.close();
		if (child.surface.isConnected) child.forceClose();
	}
	const wasTop = stack.at(-1) === layer;
	stack.splice(index, 1);
	return wasTop;
}

export function restoreLayerFocus(
	surface: HTMLElement,
	trigger: Element | null,
	previous?: Element | null
) {
	const document = surface.ownerDocument;
	const active = document.activeElement;
	if (
		trigger instanceof HTMLElement &&
		trigger.isConnected &&
		active !== trigger &&
		(!active ||
			active === previous ||
			active === document.body ||
			surface.contains(active) ||
			active.closest('dialog:not([open])'))
	) {
		trigger.focus({ preventScroll: true });
	}
}

export function mountModal(
	dialog: HTMLDialogElement,
	forceClose: () => void,
	anchor?: Element,
	trigger = dialog.ownerDocument.activeElement
) {
	const previous = dialog.ownerDocument.activeElement;
	const layer = mountLayer(dialog, anchor ?? previous, forceClose);
	dialog.showModal();
	return () => {
		const wasTop = unmountLayer(layer);
		dialog.close();
		if (wasTop) restoreLayerFocus(dialog, trigger, previous);
	};
}

function belongsTo(child: Layer, ancestor: Layer) {
	for (let layer = child.parent; layer; layer = layer.parent) {
		if (layer === ancestor) return true;
	}
	return false;
}

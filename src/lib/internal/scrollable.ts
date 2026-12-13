/** Allow keyboard scrolling without adding tab stops to short dialogs. */
export function scrollable(node: HTMLElement, open: boolean) {
	let observer: ResizeObserver | undefined;
	function update(active: boolean) {
		observer?.disconnect();
		if (!active) {
			node.removeAttribute('tabindex');
			return;
		}
		observer ??= new ResizeObserver(() => {
			if (node.scrollHeight > node.clientHeight || node.scrollWidth > node.clientWidth)
				node.tabIndex = 0;
			else node.removeAttribute('tabindex');
		});
		observer.observe(node);
	}
	update(open);
	return { update, destroy: () => observer?.disconnect() };
}

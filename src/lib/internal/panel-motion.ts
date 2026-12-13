export function panelMotion(panel: HTMLElement, index: number) {
	const content = panel.firstElementChild as HTMLElement;

	// The panel may be halfway through a resize. Sample its displayed height,
	// independent of the intrinsic size reported by the child.
	let last: number | undefined;
	const observer = new ResizeObserver(([entry]) => {
		const next = entry.borderBoxSize[0].blockSize;
		if (last !== undefined && next !== last) {
			const from = panel.getAnimations().length ? parseFloat(getComputedStyle(panel).height) : last;
			panel.classList.remove('sl-resize');
			panel.style.setProperty('--_from', from + 'px');
			panel.style.setProperty('--_to', next + 'px');
			void panel.offsetHeight;
			panel.classList.add('sl-resize');
		}
		last = next;
	});
	observer.observe(content, { box: 'border-box' });

	return {
		update(next: number) {
			const direction = Math.sign(next - index);
			index = next;
			if (!direction) return;

			// A new panel starts from the visible position during a rapid switch.
			const { opacity, translate } = getComputedStyle(content);
			if (opacity !== '1' || translate !== 'none') {
				content.style.setProperty('--_sl-panel-from-opacity', opacity);
				content.style.setProperty('--_sl-panel-from-translate', translate);
			}
			content.dataset.slPanelEnter = direction > 0 ? 'forward' : 'backward';
			void content.offsetWidth;
			delete content.dataset.slPanelEnter;
			content.style.removeProperty('--_sl-panel-from-opacity');
			content.style.removeProperty('--_sl-panel-from-translate');
		},
		destroy() {
			observer.disconnect();
		}
	};
}

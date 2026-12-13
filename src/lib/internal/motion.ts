// Read the local CSS duration in milliseconds only when needed.
export function motionDuration(node: Element): number {
	// WebKit can leave a cached MediaQueryList stale until the next render.
	if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 0;
	const time = getComputedStyle(node).getPropertyValue('--sl-duration').trim();
	const ms = parseFloat(time) * (time.endsWith('ms') ? 1 : 1000);
	return Number.isFinite(ms) ? Math.max(ms, 0) : 150;
}

// CSS owns timing. This only defers disposal while an exit is visible.
export function retire(node: HTMLElement, done: () => void) {
	const pending = node.getAnimations().filter((animation) => {
		const duration = animation.effect?.getComputedTiming().activeDuration;
		return typeof duration === 'number' && duration > 0 && duration < Infinity;
	});
	if (!pending.length) return done();
	void Promise.allSettled(pending.map((animation) => animation.finished)).then(done);
}

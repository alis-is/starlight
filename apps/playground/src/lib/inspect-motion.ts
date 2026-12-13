// The inspector runs only on demand. Slowing the animation timeline also covers
// WAAPI, keyframes and user-defined durations without changing component timers.
export function inspectMotion(canvas: HTMLElement, initial: number) {
	let frame = 0;
	const rates = new Map<Animation, number>();
	function restore() {
		cancelAnimationFrame(frame);
		for (const [animation, rate] of rates) animation.playbackRate = rate;
		rates.clear();
	}
	function update(speed: number) {
		restore();
		if (speed === 1) return;
		function inspect() {
			for (const animation of rates.keys()) {
				if (animation.playState === 'finished' || animation.playState === 'idle')
					rates.delete(animation);
			}
			for (const animation of canvas.getAnimations({ subtree: true })) {
				if (rates.has(animation) || animation.playState !== 'running') continue;
				rates.set(animation, animation.playbackRate);
				animation.playbackRate *= speed;
			}
			frame = requestAnimationFrame(inspect);
		}
		inspect();
	}
	update(initial);
	return { update, destroy: restore };
}

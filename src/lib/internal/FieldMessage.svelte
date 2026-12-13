<script lang="ts">
	let { id, message, invalid }: { id: string; message: string; invalid: boolean } = $props();

	// Keep a single live message, even when a user types through several errors.
	function measureMessage(node: HTMLElement) {
		let previous = message;
		$effect.pre(() => {
			const next = message;
			if (previous === next) return;
			previous = next;
			if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
			const style = getComputedStyle(node);
			const blockSize = style.blockSize;
			if (blockSize === 'auto') return;
			const opacity = style.opacity === '1' ? '0.35' : style.opacity;
			// Reading the new height below also commits removal of the previous
			// animation, so even an interrupted edit can use the same keyframes.
			node.classList.remove('changing');
			let stale = false;
			queueMicrotask(() => {
				if (stale) return;
				const height = node.firstElementChild?.getBoundingClientRect().height ?? 0;
				node.style.setProperty('--_from', blockSize);
				node.style.setProperty('--_to', height + 'px');
				node.style.setProperty('--_opacity', opacity);
				node.classList.add('changing');
			});
			return () => {
				stale = true;
			};
		});
	}
</script>

<div
	{id}
	aria-live="polite"
	use:measureMessage
	onanimationend={(e) => e.currentTarget.classList.remove('changing')}
>
	<span class="sl-field-hint {invalid ? 'invalid' : ''}">{message}</span>
</div>

<style lang="sass">
div
	overflow: clip

@media (prefers-reduced-motion: no-preference)
	div:global(.changing)
		animation: hint var(--sl-duration) var(--sl-ease)

	@keyframes hint
		from
			height: var(--_from)
			opacity: var(--_opacity)
		to
			height: var(--_to)

span:empty
	display: none
</style>

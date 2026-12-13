<svg
	aria-hidden="true"
	viewBox="0 0 20 20"
	width="1em"
	height="1em"
	fill="none"
	stroke="currentColor"
	stroke-width="2"
	stroke-linecap="round"
	stroke-linejoin="round"
>
	<path d="m4 10 4 4 8-8" pathLength="1" />
</svg>

<style>
	svg {
		display: block;
	}

	@media (prefers-reduced-motion: no-preference) {
		path {
			stroke-dasharray: 1;
			transform-origin: center;
			animation: draw calc(var(--sl-duration, 150ms) * 1.4) var(--sl-ease, ease-out);
		}
	}

	@keyframes draw {
		from {
			stroke-dashoffset: 1;
			scale: 0.85;
		}
	}
</style>

<script lang="ts">
	// A repeatable sky for both prerender and hydration.
	const stars = Array.from({ length: 68 }, (_, i) => ({
		x: (i * 193 + i ** 2 * 17) % 509,
		y: (i * 67 + i ** 3 * 5) % 389,
		r: 0.45 + (i % 5) * 0.16
	}));
</script>

<svg class="sky" aria-hidden="true" width="100%" height="100%">
	<defs>
		<pattern id="stars" width="509" height="389" patternUnits="userSpaceOnUse">
			{#each stars as star, i (i)}
				<circle cx={star.x} cy={star.y} r={star.r} opacity={0.16 + (i % 4) * 0.1} />
			{/each}
		</pattern>
	</defs>
	<rect width="100%" height="100%" fill="url(#stars)" />
	{#each [[9, 8], [38, 6], [91, 23], [86, 87], [14, 71], [64, 77], [96, 58]] as [x, y], i (i)}
		<svg x="{x}%" y="{y}%" width="12" height="12" viewBox="-8 -8 16 16">
			<path
				style:animation-delay="{-i * 1.7}s"
				d="M0 -8Q.5 -.5 7 0Q.5 .5 0 8Q-.5 .5 -7 0Q-.5 -.5 0 -8"
			/>
		</svg>
	{/each}
</svg>

<style lang="sass">
.sky
	position: fixed
	inset: 0
	opacity: .45
	pointer-events: none
	fill: var(--hint-color)

	path
		fill: var(--accent)
		opacity: .6

		@media (prefers-reduced-motion: no-preference)
			animation: glimmer 5s ease-in-out infinite alternate

@keyframes glimmer
	from
		opacity: .18
	to
		opacity: .95
</style>

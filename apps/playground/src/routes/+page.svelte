<script lang="ts">
	import { resolve } from '$app/paths';
	import { Card } from '@alis-is/starlight';
	import { categories } from '#lib/categories.ts';
	import Orbit from '#lib/Orbit.svelte';
	import Sky from '#lib/Sky.svelte';
</script>

<Sky />
<div class="demo-page">
	<header>
		<div>
			<h1>Starlight</h1>
			<p class="tagline">A themeable UI library for Svelte 5</p>
			<a class="examples" href={resolve('/examples')}>
				Try live examples <span aria-hidden="true">→</span>
			</a>
		</div>
		<Orbit />
	</header>

	<div class="cards">
		{#each categories() as c (c.path)}
			<a class="card-link" href={c.path}>
				<Card>
					{#snippet header()}
						<span class="icon"><c.icon /></span>
						<svg
							class="arrow"
							width="18"
							height="18"
							viewBox="0 0 18 18"
							fill="none"
							aria-hidden="true"
						>
							<path
								d="M3 9H15M10 4L15 9L10 14"
								stroke="currentColor"
								stroke-width="1.5"
								stroke-linecap="round"
								stroke-linejoin="round"
							/>
						</svg>
					{/snippet}
					<h2>{c.label}</h2>
					<p class="tagline">{c.desc}</p>
				</Card>
			</a>
		{/each}
	</div>
</div>

<style lang="sass">
header
	position: relative
	display: flex
	align-items: center
	justify-content: space-between
	padding-block: clamp(1.25rem, 4vh, 3rem)

	h1
		font-size: clamp(2.4rem, 7vw, 5rem)
		letter-spacing: -.035em
		line-height: 1.08
		font-weight: 650

	.tagline
		font-size: clamp(.95rem, 1.7vw, 1.25rem)
		line-height: 1.55

.examples
	display: inline-flex
	align-items: center
	gap: .4em
	margin-top: 1rem
	color: var(--accent)
	font-size: .94rem
	font-weight: 550
	text-decoration: none

	&:hover
		text-decoration: underline
		text-underline-offset: .25em

.cards
	display: grid
	grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr))
	gap: 1.125rem

.card-link
	--card-height: 100%
	--card-border-radius: calc(1.6 * var(--border-radius))
	--card-horizontal-spacing: 1.4rem
	--card-vertical-spacing: 1.4rem
	text-decoration: none
	color: inherit
	border-radius: var(--card-border-radius)

	.icon
		display: grid
		place-items: center
		inline-size: 2.625rem
		aspect-ratio: 1
		border-radius: 34%
		color: var(--accent)
		background: var(--accent-soft)

		@media (prefers-reduced-motion: no-preference)
			transition: border-radius calc(var(--sl-settle) * var(--sl-duration)) var(--sl-spring), background-color var(--sl-duration)

		:global(svg)
			width: 1.375rem
			fill: currentColor

	.arrow
		color: var(--hint-color)
		transition: translate var(--sl-duration) var(--sl-ease), color var(--sl-duration)

	h2
		margin: .75rem 0 .35rem
		font-size: 1.2rem

	.tagline
		font-size: .92rem

	&:hover, &:focus-visible
		--card-border: 1px solid color-mix(in srgb, var(--accent) 50%, var(--frost-border-color))

		.icon
			border-radius: 50%
			background: color-mix(in srgb, var(--accent) 15%, transparent)

		.arrow
			color: var(--accent)

		@media (prefers-reduced-motion: no-preference)
			.arrow
				translate: 3px 0

@media (max-width: 600px)
	header
		flex-direction: column-reverse
		text-align: center
		gap: 1rem
		padding: 0
</style>

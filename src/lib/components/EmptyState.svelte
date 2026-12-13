<script lang="ts">
	import Spinner from './Spinner.svelte';
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		variant?: 'empty' | 'loading' | 'error';
		description?: string;
		children?: Snippet;
		class?: string;
	}

	let { title, variant = 'empty', description, children, class: klass = '' }: Props = $props();
</script>

<div class="sl-empty-state {klass}">
	{#if variant === 'loading'}
		<span class="loader" aria-hidden="true"><Spinner variant="star" size={32} /></span>
	{:else if variant === 'error'}
		<svg
			class="error"
			viewBox="0 0 48 48"
			width="48"
			height="48"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			aria-hidden="true"
		>
			<circle cx="24" cy="24" r="16" />
			<path d="M24 16v9m0 6h.01" />
		</svg>
	{:else}
		<svg viewBox="0 0 64 48" width="64" height="48" fill="none" aria-hidden="true">
			<circle cx="30" cy="26" r="11" stroke="currentColor" />
			<ellipse
				class="orbit"
				cx="30"
				cy="26"
				rx="23"
				ry="7"
				transform="rotate(-24 30 26)"
				stroke="currentColor"
			/>
			<path class="spark" d="M50 0Q51 7 58 8Q51 9 50 16Q49 9 42 8Q49 7 50 0" fill="currentColor" />
			<circle cx="12" cy="10" r="1" fill="currentColor" />
			<circle cx="52" cy="37" r="1" fill="currentColor" />
		</svg>
	{/if}
	<div class="message" role={variant === 'error' ? 'alert' : 'status'}>
		<p class="title">{title}</p>
		{#if description}<p class="description">{description}</p>{/if}
	</div>
	{#if children}<div class="actions">{@render children()}</div>{/if}
</div>

<style lang="sass">
.sl-empty-state
	display: grid
	justify-items: center
	grid-template-columns: minmax(0, 1fr)
	line-height: 1.5
	gap: var(--spacing-f2, .5rem)
	padding: calc(2 * var(--spacing, 1rem)) var(--spacing, 1rem)
	text-align: center
	color: var(--text-color)

	svg
		color: var(--accent)

	.loader
		display: grid
		place-items: center
		height: 48px

	.error
		color: var(--error-color)

	.orbit
		opacity: .65

	@media (prefers-reduced-motion: no-preference)
		.spark
			transform-box: fill-box
			transform-origin: center
			transition: transform calc(2 * var(--sl-duration)) var(--sl-spring)

		&:is(:hover, :focus-within) .spark
			transform: rotate(45deg) scale(1.2)

		svg, .loader
			animation: arrive calc(var(--sl-settle) * var(--sl-duration)) var(--sl-ease)

	@keyframes arrive
		from
			opacity: 0
			transform: translateY(4px) scale(.85)

	p
		margin: 0
		overflow-wrap: anywhere

	.title
		font-weight: 650
		letter-spacing: -.015em
		font-size: 1.125rem

	.description
		max-width: 38ch
		text-wrap: pretty
		margin-top: .25em
		color: var(--hint-color, currentColor)
		font-size: .9em

	.actions
		display: flex
		flex-wrap: wrap
		justify-content: center
		gap: inherit
		max-inline-size: 100%
		margin-top: .625rem
</style>

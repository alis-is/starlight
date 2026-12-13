<script lang="ts">
	interface Props {
		calendar?: boolean;
		label: string;
		expanded: boolean;
		controls: string;
		disabled: boolean;
		toggle: () => void;
	}

	let { calendar, label, expanded, controls, disabled, toggle }: Props = $props();
</script>

<button
	type="button"
	class="picker-trigger"
	{disabled}
	onclick={toggle}
	aria-label={label}
	aria-haspopup="dialog"
	aria-expanded={expanded}
	aria-controls={expanded ? controls : undefined}
>
	<svg
		aria-hidden="true"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="1.8"
		stroke-linecap="round"
		stroke-linejoin="round"
	>
		<path
			d={calendar
				? 'M7 3v4m10-4v4M3 10h18M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3Z'
				: 'M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 1 1 18 0Z'}
		/>
	</svg>
</button>

<style lang="sass">
.picker-trigger
	display: grid
	place-items: center
	flex: none
	inline-size: max(var(--picker-trigger-min-size, 28px), 1.75em)
	margin-block: -.125em
	aspect-ratio: 1
	padding: 0
	border: none
	border-radius: calc(var(--input-border-radius) * .75)
	background: transparent
	color: var(--picker-trigger-color, var(--sl-muted))
	font: inherit
	cursor: pointer
	touch-action: manipulation
	transition: background-color var(--sl-duration), color var(--sl-duration), scale var(--sl-duration) var(--sl-ease)

	&:hover:enabled, &[aria-expanded="true"]
		background: var(--accent-soft)
		color: var(--accent)

	&:enabled:active
		background-color: var(--sl-pressed)

	&:focus-visible
		outline: var(--sl-focus-ring)
		outline-offset: -2px

	&:disabled
		cursor: not-allowed

	@media (pointer: coarse)
		inline-size: var(--sl-touch-target)
		margin-block: 0

	@media (prefers-reduced-motion: no-preference)
		&:active:enabled
			scale: .9

	svg
		inline-size: 1.125em
</style>

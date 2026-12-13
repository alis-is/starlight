<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import type GridColumnSettings from './GridColumnSettings.svelte';
	import { getLocale } from './locale.ts';

	const props: ComponentProps<typeof GridColumnSettings> = $props();
	const i18n = getLocale();
	const panelId = $props.id();

	let open = $state(false);
	let pending = false;
	let Settings = $state.raw<typeof GridColumnSettings | null>();
	let trigger: HTMLButtonElement;

	async function toggle() {
		open = !open;
		if (!open || Settings || pending) return;

		pending = true;
		Settings = undefined;
		try {
			Settings = (await import('./GridColumnSettings.svelte')).default;
		} catch {
			Settings = null;
		} finally {
			pending = false;
		}
	}

	function leave(event: KeyboardEvent) {
		if (event.key !== 'Escape' || event.defaultPrevented || !open) return;
		event.preventDefault();
		open = false;
		trigger.focus();
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape dismisses the disclosure from any of its controls.) -->
<div
	class="column-controls"
	role="group"
	aria-label={i18n.text('Column settings')}
	onkeydown={leave}
>
	<button
		bind:this={trigger}
		type="button"
		class="trigger"
		aria-expanded={open}
		aria-controls={open ? panelId : undefined}
		onclick={toggle}
	>
		<svg aria-hidden="true" viewBox="0 0 16 16" fill="none">
			<rect x="2.5" y="3.5" width="11" height="9" rx="1" />
			<path d="M6 3.5v9m4-9v9" />
		</svg>
		{i18n.text('Columns')}
		<svg class="chevron" aria-hidden="true" viewBox="0 0 16 16" fill="none">
			<path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
		</svg>
	</button>
	{#if open}
		<div class="panel" id={panelId}>
			{#if Settings}
				<Settings {...props} />
			{:else if Settings === null}
				<p class="feedback" role="alert">{i18n.text('Column settings could not be loaded.')}</p>
			{:else}
				<p class="feedback" role="status">{i18n.text('Loading column settings…')}</p>
			{/if}
		</div>
	{/if}
</div>

<style lang="sass">
.column-controls
	margin-block-end: var(--spacing-f2, .5rem)
	color: var(--text-color)
	font-size: .875em
	--grid-controls-border: var(--data-grid-border-color, var(--frost-border-color, #80808033))

	:global(button)
		display: inline-flex
		align-items: center
		justify-content: center
		gap: .4em
		color: inherit
		font: inherit
		cursor: pointer
		background: none
		border: 1px solid transparent
		border-radius: var(--border-radius)

		&:focus-visible
			outline: var(--sl-focus-ring, 2px solid var(--accent))
			outline-offset: 2px

		&:enabled:hover
			background: var(--accent-soft)

		&:enabled:active
			background-color: var(--sl-pressed)

		@media (prefers-reduced-motion: no-preference)
			transition: background var(--sl-duration, 150ms) var(--sl-ease, ease-out), scale var(--sl-duration, 150ms) var(--sl-spring, ease-out)

			&:enabled:active
				scale: .97

		@media (forced-colors: active)
			border-color: ButtonText

			&:focus-visible
				outline-color: Highlight

	.trigger
		display: flex
		min-block-size: var(--sl-control-height, 2.5rem)
		padding-inline: .75em
		border-color: var(--input-border-color, var(--grid-controls-border))
		background: var(--card-background-color, Canvas)
		font-weight: 600

		@media (pointer: coarse)
			min-block-size: var(--sl-touch-target, 2.75rem)

		.chevron
			color: var(--hint-color, currentColor)
			@media (prefers-reduced-motion: no-preference)
				transition: rotate var(--sl-duration, 150ms) var(--sl-spring, ease-out)

		&[aria-expanded="true"] .chevron
			rotate: 180deg

	.panel
		inline-size: min(100%, 24rem)
		margin-block-start: var(--spacing-f2, .5rem)

	.feedback
		margin: 0
		padding: .75em
		overflow-wrap: anywhere
		color: var(--hint-color, currentColor)

		&[role="alert"]
			color: var(--error-color, currentColor)

	:global(svg)
		flex: none
		inline-size: 1.15em
		block-size: 1.15em
		stroke: currentColor
		stroke-width: 1.4
		stroke-linecap: round
		stroke-linejoin: round
</style>

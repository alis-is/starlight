<script lang="ts">
	import { tick } from 'svelte';
	import GridCheckBox from './GridCheckBox.svelte';
	import { getLocale } from './locale.ts';

	type Column = { key: string; label: string; visible: boolean; hideable: boolean };
	let {
		columns,
		visibility,
		reordering,
		ontoggle,
		onmove,
		onreset
	}: {
		columns: Column[];
		visibility: boolean;
		reordering: boolean;
		ontoggle: (key: string) => void;
		onmove: (key: string, step: number) => void;
		onreset: () => void;
	} = $props();
	const i18n = getLocale();
	const count = $derived(columns.filter((column) => column.visible).length);

	async function move(event: MouseEvent, key: string, step: number) {
		const button = event.currentTarget as HTMLButtonElement;
		const hadFocus = button.ownerDocument.activeElement === button;
		onmove(key, step);
		await tick();
		if (!hadFocus || !button.isConnected) return;
		if (button.ownerDocument.activeElement === button.ownerDocument.body || button.disabled) {
			const target = button.disabled
				? button.parentElement?.querySelector<HTMLButtonElement>('button:enabled')
				: button;
			target?.focus({ preventScroll: true });
		}
	}
</script>

<div class="settings">
	<div class="panel-header">
		<span class="count">
			{i18n.text('{count} of {total} visible', { count, total: columns.length })}
		</span>
		<button class="reset" type="button" onclick={onreset}>{i18n.text('Reset columns')}</button>
	</div>
	<ul>
		{#each columns as column, index (column.key)}
			<li>
				{#if visibility}
					<GridCheckBox
						showLabel
						label={column.label}
						checked={column.visible}
						disabled={!column.hideable}
						onchange={() => ontoggle(column.key)}
					/>
				{:else}
					<span>{column.label}</span>
				{/if}
				{#if reordering}
					<div class="reorder">
						{#each [-1, 1] as step (step)}
							{@const label = i18n.text(step === -1 ? 'Move {label} up' : 'Move {label} down', {
								label: column.label
							})}
							<button
								type="button"
								aria-label={label}
								title={label}
								disabled={index + step < 0 || index + step >= columns.length}
								onclick={(event) => move(event, column.key, step)}
							>
								<svg aria-hidden="true" viewBox="0 0 16 16" fill="none">
									<path d={step === -1 ? 'M8 12.5v-9m-4 4 4-4 4 4' : 'M8 3.5v9m-4-4 4 4 4-4'} />
								</svg>
							</button>
						{/each}
					</div>
				{/if}
			</li>
		{/each}
	</ul>
</div>

<style lang="sass">
.settings
	background: var(--card-background-color, Canvas)
	border: 1px solid var(--grid-controls-border)
	border-radius: var(--border-radius)
	box-shadow: var(--card-box-shadow, none)

	.panel-header, li
		display: flex
		flex-wrap: wrap
		align-items: center
		justify-content: space-between
		gap: .5em
		padding: .25em .75em

	.panel-header
		border-block-end: 1px solid var(--grid-controls-border)

	.count
		color: var(--hint-color, currentColor)
		font-variant-numeric: tabular-nums

	.reset
		min-block-size: 2rem
		padding-inline: .5em

	ul
		padding: 0
		margin: 0
		max-block-size: 18rem
		overflow: auto
		list-style: none

	li
		min-block-size: 2rem
		overflow-wrap: anywhere

		> span, :global(.sl-checkbox)
			flex: 1 1 8rem
			min-inline-size: 0

		:global(.sl-checkbox)
			inline-size: auto

		& + li
			border-block-start: 1px solid var(--grid-controls-border)

	.reorder
		display: flex
		gap: .25em
		margin-inline-start: auto

		button
			inline-size: 2rem
			block-size: 2rem
			padding: 0

			&:disabled
				cursor: not-allowed
				opacity: var(--sl-disabled-opacity, .55)

	@media (pointer: coarse)
		button, .reorder button
			min-block-size: var(--sl-touch-target, 2.75rem)

		.reorder button
			min-inline-size: var(--sl-touch-target, 2.75rem)

</style>

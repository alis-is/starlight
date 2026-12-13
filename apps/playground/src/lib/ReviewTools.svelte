<script lang="ts">
	import { getContext } from 'svelte';
	import { THEMES, type Theme } from './theme.ts';

	interface Props {
		name: string;
		comparing?: boolean;
		pair?: Theme[];
		rate?: number;
	}
	const theme = getContext<() => Theme>('playground-theme');
	let {
		name,
		comparing = $bindable(false),
		pair = $bindable(['dark', 'light']),
		rate = $bindable(1)
	}: Props = $props();
	const id = $props.id();
	const checks = [
		'Reach every action by keyboard and check the focus order.',
		'Check accessible names, values and state changes with a screen reader.',
		'Verify focus indicators and contrast in both themes and forced colors.',
		'Zoom to 200% and check for clipped text or lost actions.',
		'Enable reduced motion and verify that the interaction still works.'
	];
	let expanded = $state(false);
	let results = $state<Record<string, boolean[]>>({});
	const checked = $derived(results[name]?.filter(Boolean).length ?? 0);
	function toggleCompare() {
		if (!comparing) pair = [theme(), theme() === 'light' ? 'dark' : 'light'];
		comparing = !comparing;
	}
</script>

<div class="review">
	<div class="tools">
		<button type="button" aria-pressed={comparing} onclick={toggleCompare}>
			<svg aria-hidden="true" viewBox="0 0 20 20">
				<rect x="2" y="3" width="16" height="14" rx="2" /><path d="M10 3v14" />
			</svg>
			Compare themes
		</button>
		<label>
			<svg aria-hidden="true" viewBox="0 0 20 20">
				<path d="M3 15a8 8 0 1 1 14 0M10 11l4-4" /><circle cx="10" cy="11" r="1" />
			</svg>
			Motion
			<select aria-label="Motion playback speed" bind:value={rate}>
				{#each [1, 0.5, 0.25, 0.1] as speed (speed)}
					<option value={speed}>{speed}×</option>
				{/each}
			</select>
		</label>
		<button
			type="button"
			aria-expanded={expanded}
			aria-controls={id}
			onclick={() => (expanded = !expanded)}
		>
			<svg aria-hidden="true" viewBox="0 0 20 20">
				<path d="M2 5l2 2 4-4M2 13l2 2 4-4M11 5h7m-7 8h7" />
			</svg>
			Accessibility <span>{checked}/{checks.length}</span>
		</button>
	</div>
	{#if comparing}
		<div class="compare">
			{#each ['First', 'Second'] as position, i (position)}
				<label>
					{position} theme
					<select bind:value={pair[i]}>
						{#each THEMES as t (t)}<option value={t}>{t}</option>{/each}
					</select>
				</label>
			{/each}
		</div>
	{/if}
	{#if rate !== 1}
		<p>
			Interact with the preview to inspect its motion at {rate}× speed. Your reduced motion
			preference still applies.
		</p>
	{/if}
	<div {id} hidden={!expanded}>
		<fieldset>
			<legend>Manual checks for {name}</legend>
			{#each checks as item, i (item)}
				<label>
					<input
						type="checkbox"
						checked={results[name]?.[i] ?? false}
						onchange={(e) => {
							const next = [...(results[name] ?? [])];
							next[i] = e.currentTarget.checked;
							results[name] = next;
						}}
					/>
					{item}
				</label>
			{/each}
		</fieldset>
	</div>
</div>

<style lang="sass">
.review
	font-size: .825rem
	color: var(--hint-color)
.tools, .compare, button, label
	display: flex
	align-items: center
	gap: .5rem

.tools, .compare
	flex-wrap: wrap
	gap: .25rem .75rem

.compare
	display: grid
	grid-template-columns: repeat(auto-fit,minmax(min(100%,13rem),1fr))
	gap: .75rem
	margin: .6rem 0 .25rem

	label
		flex-wrap: wrap
		justify-content: space-between

	select
		min-width: 6rem
		text-transform: capitalize

svg
	width: 1.1rem
	height: 1.1rem
	fill: none
	stroke: currentColor
	stroke-width: 1.45
	stroke-linejoin: round
	stroke-linecap: round

button, select
	font: inherit
	font-weight: 500
	cursor: pointer
	border: none
	border-radius: var(--border-radius)
	padding: .4rem .55rem
	color: inherit
	background: transparent
	transition: color var(--sl-duration), background var(--sl-duration)

	&:is(:hover, :focus-visible)
		color: var(--text-color)
		background: var(--box-background-color)

	&:focus-visible
		outline: var(--sl-focus-ring)
		outline-offset: 1px

	@media (pointer: coarse)
		min-height: var(--sl-touch-target)

button[aria-pressed="true"], button[aria-expanded="true"]
	color: var(--accent)
	background: var(--accent-soft)

select
	border: 1px solid var(--input-border-color)
	color: var(--text-color)
	background: var(--card-background-color)
	padding: .3rem

span
	font-size: .75rem
	font-variant-numeric: tabular-nums

fieldset
	color: var(--text-color)
	background: var(--card-background-color)
	margin: 1rem 0 0
	border: 1px solid var(--frost-border-color)
	padding: .75rem 1rem
	border-radius: var(--border-radius)
	min-width: 0

	legend
		font-weight: 600
		padding-inline: .5rem

	label
		cursor: pointer
		min-height: 2rem
		padding-block: .2rem

	input
		accent-color: var(--accent-strong)
		margin: 0 .25rem 0 0
		width: 1rem
		height: 1rem
		flex: none

p
	margin: .5rem 0
</style>

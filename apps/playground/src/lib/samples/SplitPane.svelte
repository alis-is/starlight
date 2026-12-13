<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { SplitPane } from '@alis-is/starlight';

	const observations = [
		{
			name: 'Mare Imbrium',
			note: 'The low Sun brings the ridges around Archimedes into sharp relief.',
			instrument: '150 mm reflector',
			filter: 'Neutral density'
		},
		{
			name: 'Tycho',
			note: 'The brightest rays are visible across the southern highlands.',
			instrument: '150 mm reflector',
			filter: 'None'
		},
		{
			name: 'Alpine Valley',
			note: 'The valley floor is visible, with its central rille appearing in steady air.',
			instrument: '200 mm reflector',
			filter: 'Red'
		}
	];
	let selected = $state(0);
	let width = $state(35);
	const observation = $derived(observations[selected]);
</script>

<SplitPane
	class="workspace"
	style="block-size: 15rem"
	label="Resize observation browser"
	bind:size={width}
	min={20}
	max={75}
	step={5}
>
	{#snippet first()}
		<nav aria-label="Observations">
			<p class="label">Observations</p>
			{#each observations as entry, index (entry.name)}
				<button type="button" aria-pressed={selected === index} onclick={() => (selected = index)}>
					{entry.name}
				</button>
			{/each}
		</nav>
	{/snippet}
	{#snippet second()}
		<SplitPane
			orientation="vertical"
			style="block-size: 100%"
			label="Resize observation notes"
			size={60}
			min={25}
			max={80}
			step={5}
		>
			{#snippet first()}
				<div class="notes">
					<p class="label">Field notes</p>
					<p class="title">{observation.name}</p>
					<p>{observation.note}</p>
				</div>
			{/snippet}
			{#snippet second()}
				<dl class="notes equipment">
					<div>
						<dt>Instrument</dt>
						<dd>{observation.instrument}</dd>
					</div>
					<div>
						<dt>Filter</dt>
						<dd>{observation.filter}</dd>
					</div>
				</dl>
			{/snippet}
		</SplitPane>
	{/snippet}
</SplitPane>

<style>
	:global(.workspace.sl-split-pane) {
		inline-size: min(100%, 37rem);
		padding: 0.375rem;
		border: 1px solid var(--sl-border);
		border-radius: var(--border-radius);
		background: var(--sl-surface);
	}

	nav,
	.notes {
		box-sizing: border-box;
		display: grid;
		align-content: start;
		gap: 0.375rem;
		min-block-size: 100%;
		padding: max(0.5rem, var(--spacing-f2));
		border-radius: calc(var(--border-radius) / 2);
		overflow-wrap: anywhere;
	}

	nav,
	.equipment {
		background: var(--box-background-color);
	}

	.label,
	dt {
		color: var(--sl-muted);
		font-size: 0.8125rem;
	}

	p,
	dl,
	dd {
		margin: 0;
	}

	.title {
		font-weight: 650;
	}

	button {
		padding: 0.375rem 0.5rem;
		border: 0;
		border-radius: 0.25rem;
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: start;
		cursor: pointer;
	}

	button[aria-pressed='true'] {
		background: color-mix(in srgb, var(--accent) 15%, transparent);
		font-weight: 600;
	}

	button:focus-visible {
		outline: var(--sl-focus-ring);
		outline-offset: -2px;
	}

	@media (pointer: coarse) {
		button {
			min-block-size: var(--sl-touch-target);
		}
	}

	.equipment {
		grid-template-columns: repeat(auto-fit, minmax(min(7rem, 100%), 1fr));
	}
</style>

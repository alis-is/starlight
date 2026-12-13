<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, SplitPane, TreeView } from '@alis-is/starlight';

	const targets = [
		{
			value: 'm31',
			label: 'Andromeda',
			type: 'Spiral galaxy',
			notes: 'Frame the two companion galaxies just outside the bright core.'
		},
		{
			value: 'm42',
			label: 'Orion',
			type: 'Emission nebula',
			notes: 'Use a short exposure to preserve detail in the Trapezium.'
		},
		{
			value: 'm45',
			label: 'Pleiades',
			type: 'Open cluster',
			notes: 'Leave room for the faint blue reflection nebula around the cluster.'
		}
	];
	let selected = $state('m31');
	let queue = $state<string[]>([]);
	const target = $derived(targets.find((item) => item.value === selected));
	const queued = $derived(queue.includes(selected));

	function toggle() {
		queue = queued ? queue.filter((id) => id !== selected) : [...queue, selected];
	}
</script>

<section aria-label="Observation planner">
	<header>
		<strong>Night planner</strong>
		<span role="status">{queue.length} queued</span>
	</header>
	<SplitPane label="Resize target list" class="browser" size={35} min={25} max={60}>
		{#snippet first()}
			<nav aria-label="Catalogue">
				<TreeView items={targets} label="Targets" bind:value={selected} />
			</nav>
		{/snippet}
		{#snippet second()}
			{#if target}
				<article>
					<small>{target.value.toUpperCase()} · {target.type}</small>
					<h2>{target.label}</h2>
					<p>{target.notes}</p>
					<Button
						type="button"
						label={queued ? 'Remove from queue' : 'Add to queue'}
						variant={queued ? 'secondary' : 'primary'}
						onclick={toggle}
					/>
				</article>
			{/if}
		{/snippet}
	</SplitPane>
</section>

<style>
	section {
		container-type: inline-size;
		width: min(100%, 42rem);
		border: 1px solid var(--sl-border);
		border-radius: calc(2 * var(--border-radius));
		background: var(--sl-surface);
		overflow-wrap: anywhere;
	}
	header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		padding: 1rem 1.25rem;
		border-bottom: 1px solid var(--sl-border);
	}
	span,
	small {
		color: var(--accent);
		font-size: 0.8125rem;
		font-weight: 600;
	}
	nav {
		padding: 0.5rem;
	}
	article {
		padding: 1.25rem;
		--button-width: auto;
	}
	h2 {
		margin: 0.25rem 0;
		font-size: 1.5rem;
		letter-spacing: -0.03em;
	}
	p {
		margin: 0.75rem 0 1.25rem;
		color: var(--sl-muted);
		line-height: 1.5;
	}
	@container (width < 32rem) {
		section :global(.sl-split-pane.browser) {
			display: block;
		}
		section :global(.browser > [role='separator']) {
			display: none;
		}
		nav {
			border-bottom: 1px solid var(--sl-border);
		}
	}
</style>

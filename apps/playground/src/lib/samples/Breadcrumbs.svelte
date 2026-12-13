<script lang="ts">
	import { Breadcrumbs, Button } from '@alis-is/starlight';
	import '@alis-is/starlight/core.sass';

	const folders = ['Projects', 'Website', 'Drafts'];
	let depth = $state(1);
	const crumbs = $derived(
		folders.slice(0, depth + 1).map((label, index) => ({
			label,
			onclick: () => (depth = index)
		}))
	);
</script>

<div class="folders">
	<Breadcrumbs items={crumbs} />
	{#if depth < folders.length - 1}
		<Button
			type="button"
			label={`Open ${folders[depth + 1]}`}
			variant="secondary"
			onclick={() => (depth += 1)}
		/>
	{:else}
		<p>Homepage copy and launch notes</p>
	{/if}
</div>

<style>
	.folders {
		display: grid;
		justify-items: start;
		gap: var(--spacing);
		--button-width: auto;
	}

	p {
		margin: 0;
	}
</style>

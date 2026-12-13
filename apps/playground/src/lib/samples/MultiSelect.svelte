<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Select, type SelectItem } from '@alis-is/starlight';

	const options: SelectItem[] = [
		{ value: 'accessibility', label: 'Accessibility', group: 'Design' },
		{ value: 'typography', label: 'Typography', group: 'Design' },
		{ value: 'svelte', label: 'Svelte', group: 'Engineering' },
		{ value: 'typescript', label: 'TypeScript', group: 'Engineering' }
	];
	let selected = $state<SelectItem[]>([]);
</script>

<div class="topics">
	<Select
		label="Workshop topics"
		placeholder="Choose topics"
		multiple
		bind:values={selected}
		searchable
		{options}
	/>
	<p aria-live="polite">{selected.length} selected</p>
</div>

<style>
	.topics {
		display: grid;
		gap: var(--spacing);
		width: 100%;
		min-width: 0;
	}

	p {
		margin: 0;
	}
</style>

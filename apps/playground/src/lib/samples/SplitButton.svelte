<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { SplitButton } from '@alis-is/starlight';

	const formats = [
		{ label: 'Save as PDF', value: 'PDF' },
		{ label: 'Save as plain text', value: 'plain text' }
	];
	let status = $state('');
</script>

<SplitButton
	label="Save draft"
	menuLabel="Save options"
	items={formats}
	onclick={() => (status = 'Draft saved')}
	onselect={(item) => (status = `Saved as ${item.value}`)}
/>
{#if status}<p role="status">{status}</p>{/if}

<style>
	p {
		margin: var(--spacing-f2) 0 0;
	}
</style>

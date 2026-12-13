<script lang="ts">
	import { EmptyState, Tabs } from '@alis-is/starlight';
</script>

<Tabs
	label="Content states"
	tabs={[
		{ label: 'Loading', value: 'loading' },
		{ label: 'Empty', value: 'empty' },
		{ label: 'Error', value: 'error' }
	]}
>
	{#snippet panel({ value })}
		{#if value === 'loading'}
			<EmptyState variant="loading" title="Loading observations…" />
		{:else if value === 'error'}
			<EmptyState
				variant="error"
				title="Couldn’t load observations"
				description="Check your connection and try again."
			/>
		{:else}
			<EmptyState
				title="No observations yet"
				description="Your saved observations will appear here."
			/>
		{/if}
	{/snippet}
</Tabs>

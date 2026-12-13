<script lang="ts">
	import { Tabs } from '@alis-is/starlight';
	import '@alis-is/starlight/core.sass';

	let view = $state('hours');
</script>

<Tabs
	label="Library information"
	tabs={[
		{ label: 'Hours', value: 'hours' },
		{ label: 'Location', value: 'location' }
	]}
	bind:value={view}
>
	{#snippet panel({ value })}
		<p>{value === 'hours' ? 'Weekdays, 9 AM to 6 PM' : '54 Maple Street, next to the park'}</p>
	{/snippet}
</Tabs>

<style>
	p {
		margin: 0;
	}
</style>

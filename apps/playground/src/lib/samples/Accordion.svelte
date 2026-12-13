<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Accordion } from '@alis-is/starlight';

	const items = [
		{ label: 'Library hours', value: 'hours' },
		{ label: 'Getting here', value: 'directions' },
		{ label: 'Book returns', value: 'returns' }
	];
	const details: Record<string, string> = {
		hours: 'Monday to Saturday, 9 AM to 6 PM.',
		directions: 'The entrance is on Maple Street, next to the park.',
		returns: 'Use the return slot by the entrance at any time.'
	};
</script>

<div class="details">
	<Accordion
		headingLevel={2}
		{items}
		label="Library information"
		defaultValue={['hours']}
		landmarks
	>
		{#snippet panel({ item })}
			<p>{details[item.value]}</p>
		{/snippet}
	</Accordion>
</div>

<style>
	.details {
		inline-size: min(100%, 30rem);
	}
</style>

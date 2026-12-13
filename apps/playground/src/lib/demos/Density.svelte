<script lang="ts">
	import { Toggle, Input, Button, Card } from '@alis-is/starlight';
	let location = $state('');
	let compact = $state(false);
</script>

<Toggle bind:checked={compact} label="Compact spacing" />
<div data-sl-density={compact ? 'compact' : 'comfortable'} style="margin-top: 1rem">
	<Card title="Observation log">
		<Input bind:value={location} label="Location" placeholder="Observatory name" />
		{#snippet footer()}
			<Button
				label="Clear"
				variant="secondary"
				disabled={!location}
				onclick={() => (location = '')}
				--button-width="auto"
			/>
		{/snippet}
	</Card>
</div>

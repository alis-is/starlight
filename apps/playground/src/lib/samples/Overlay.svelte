<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Overlay, Button, Card } from '@alis-is/starlight';
	let open = $state(false);
</script>

<Button label="View details" onclick={() => (open = true)} />
<Overlay bind:open aria-label="Observation details">
	{#snippet children({ close })}
		<Card title="Observation details">
			Europa · Visible at sunset
			{#snippet footer()}
				<Button label="Close" onclick={close} />
			{/snippet}
		</Card>
	{/snippet}
</Overlay>

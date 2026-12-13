<script lang="ts">
	import { Button, Card } from '@alis-is/starlight';
	import '@alis-is/starlight/core.sass';

	let attending = $state(false);
</script>

<Card title="Studio tour">
	<p>Friday at 2:00 PM · Main lobby</p>
	<p class="status" aria-live="polite">
		{attending ? 'You’re on the guest list.' : 'Registration is open.'}
	</p>
	{#snippet footer()}
		<Button
			type="button"
			label={attending ? 'Cancel RSVP' : 'RSVP'}
			variant={attending ? 'secondary' : 'primary'}
			onclick={() => (attending = !attending)}
			--button-width="auto"
		/>
	{/snippet}
</Card>

<style>
	p {
		margin: 0;
	}

	.status {
		margin-block-start: var(--spacing-f2);
		color: var(--hint-color);
	}
</style>

<script>
	import '@alis-is/starlight/core.sass';
	import { Alert, Button } from '@alis-is/starlight';

	let visible = $state(true);
</script>

{#if visible}
	<Alert
		variant="success"
		title="Preferences saved"
		dismissible
		ondismiss={() => (visible = false)}
	>
		Your changes will apply the next time you sign in.
	</Alert>
{:else}
	<Button
		type="button"
		label="Save preferences"
		onclick={() => (visible = true)}
		--button-width="auto"
	/>
{/if}

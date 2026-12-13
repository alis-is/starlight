<script lang="ts">
	import { Alert, Button } from '@alis-is/starlight';
	import { InfoIcon } from '@alis-is/starlight/la';
	import { rowMotion, withExits } from '@alis-is/starlight/internal/with-exits.svelte.js';
	import '@alis-is/starlight/internal/row-motion.css';
	let showError = $state(true);
	const controls = withExits(
		() => [showError],
		(show) => show
	);
</script>

<div style="display: flex; flex-direction: column; gap: var(--spacing)">
	<Alert variant="info" title="Heads up">
		{#snippet icon()}<InfoIcon />{/snippet}
		This is an inline informational callout.
	</Alert>
	<Alert variant="success" title="Saved">Your changes were saved successfully.</Alert>
	<Alert variant="warning">Your trial ends in 3 days.</Alert>
	<div>
		{#each controls.rows as show (show)}
			<div style:display="grid" {@attach rowMotion(controls, show)}>
				{#if show}
					<Alert variant="error" title="Error" dismissible ondismiss={() => (showError = false)}>
						Something went wrong. Try again.
					</Alert>
				{:else}
					<Button
						variant="secondary"
						label="Show error"
						onclick={() => (showError = true)}
						--button-width="auto"
					/>
				{/if}
			</div>
		{/each}
	</div>
</div>

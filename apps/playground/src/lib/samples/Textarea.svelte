<script>
	import '@alis-is/starlight/core.sass';
	import { Button, Textarea } from '@alis-is/starlight';

	let instructions = $state('');
</script>

<div class="instructions">
	<Textarea
		label="Delivery instructions"
		placeholder="Leave the package by the side door."
		bind:value={instructions}
		autosize
		characterCount
		maxlength={160}
	/>
	<Button
		type="button"
		variant="secondary"
		label="Clear instructions"
		disabled={!instructions}
		onclick={() => (instructions = '')}
		--button-width="auto"
	/>
</div>

<style>
	.instructions {
		display: grid;
		gap: 0.75rem;
	}
</style>

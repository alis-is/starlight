<script>
	import '@alis-is/starlight/core.sass';
	import { Button, ProgressBar } from '@alis-is/starlight';

	const total = 5;
	let uploaded = $state(2);
	const complete = $derived(uploaded === total);
</script>

<div class="upload">
	<ProgressBar
		message={complete ? 'Upload complete' : 'Uploading photos'}
		progress={uploaded}
		{total}
		hint={`${uploaded} of ${total} photos`}
	/>
	<Button
		type="button"
		variant="secondary"
		label={complete ? 'Start over' : 'Upload next photo'}
		onclick={() => (uploaded = complete ? 0 : uploaded + 1)}
		--button-width="auto"
	/>
</div>

<style>
	.upload {
		display: grid;
		justify-items: start;
		gap: 0.75rem;
	}
</style>

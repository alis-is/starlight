<script>
	import '@alis-is/starlight/core.sass';
	import { Toggle } from '@alis-is/starlight';

	let weeklyDigest = $state(true);
</script>

<Toggle label="Email me a weekly digest" role="switch" bind:checked={weeklyDigest} />
<p aria-live="polite">
	{weeklyDigest ? 'Expect an email every Friday.' : 'Your digest is still available in the app.'}
</p>

<style>
	p {
		margin: 0.5rem 0 0;
		color: var(--hint-color);
	}
</style>

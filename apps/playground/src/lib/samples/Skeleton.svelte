<script>
	import '@alis-is/starlight/core.sass';
	import { Avatar, Button, Skeleton } from '@alis-is/starlight';

	let loading = $state(true);
</script>

<div class="profile" aria-label="Team member" role="group">
	<Skeleton {loading} crossfade circle width="2.5rem">
		<Avatar name="Jordan Lee" />
	</Skeleton>
	<div class="details">
		<Skeleton {loading} crossfade width="60%">
			<a href="mailto:jordan.lee@example.com">Jordan Lee</a>
		</Skeleton>
		<Skeleton {loading} crossfade width="85%">Product designer</Skeleton>
	</div>
</div>

<Button
	type="button"
	variant="secondary"
	label={loading ? 'Show profile' : 'Reset profile'}
	onclick={() => (loading = !loading)}
	--button-width="auto"
/>

<style>
	.profile {
		display: grid;
		grid-template-columns: 2.5rem minmax(0, 1fr);
		align-items: center;
		gap: 0.75rem;
		max-width: 16rem;
		margin-block-end: 0.75rem;
	}

	.details {
		overflow-wrap: anywhere;
	}
</style>

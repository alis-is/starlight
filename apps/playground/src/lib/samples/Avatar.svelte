<script lang="ts">
	import { Avatar, Input } from '@alis-is/starlight';
	import '@alis-is/starlight/core.sass';

	let name = $state('Maya Chen');
</script>

<div class="profile">
	<Avatar name={name.trim() || 'Guest'} />
	<Input label="Display name" bind:value={name} />
</div>

<style>
	.profile {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: end;
		gap: var(--spacing);
	}
</style>

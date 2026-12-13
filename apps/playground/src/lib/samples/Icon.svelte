<script lang="ts">
	import { Icon, Toggle } from '@alis-is/starlight';
	import Star from '@alis-is/starlight/la/icons/star.svelte';
	import FilledStar from '@alis-is/starlight/la/icons/star-solid.svelte';
	import '@alis-is/starlight/core.sass';

	let starred = $state(false);
</script>

<div class="action">
	<div aria-hidden="true">
		<Icon icon={starred ? FilledStar : Star} />
	</div>
	<Toggle label="Star conversation" bind:checked={starred} />
</div>

<style>
	.action {
		display: flex;
		align-items: center;
		gap: var(--spacing-f2);
		--icon-size: 1.25rem;
		--icon-color: var(--accent);
	}
</style>

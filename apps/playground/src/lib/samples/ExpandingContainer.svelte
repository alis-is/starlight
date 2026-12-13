<script lang="ts">
	import { ExpandingContainer, Toggle } from '@alis-is/starlight';
	import '@alis-is/starlight/core.sass';

	let gift = $state(false);
</script>

<Toggle label="Sending a gift" bind:checked={gift} />
<ExpandingContainer isOpen={gift}>
	<p>We’ll leave the prices off the packing slip and include a gift receipt.</p>
</ExpandingContainer>

<style>
	p {
		margin: 0;
		padding-block-start: var(--spacing-f2);
	}
</style>

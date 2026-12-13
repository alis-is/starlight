<script lang="ts">
	import { Separator, Toggle } from '@alis-is/starlight';
	import '@alis-is/starlight/core.sass';

	let sideBySide = $state(false);
</script>

<div class="summary" class:side-by-side={sideBySide}>
	<span><strong>4</strong> open</span>
	<Separator vertical={sideBySide} />
	<span><strong>8</strong> resolved</span>
</div>
<Toggle label="Side by side" bind:checked={sideBySide} />

<style>
	.summary {
		display: flex;
		flex-direction: column;
		gap: var(--spacing-f2);
		margin-block-end: var(--spacing);
	}

	.summary.side-by-side {
		flex-direction: row;
	}
</style>

<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { FileInput } from '@alis-is/starlight';

	let files = $state<FileList>();
	const count = $derived(files?.length ?? 0);
</script>

<FileInput label="Attach receipts" bind:value={files} multiple />
<p aria-live="polite">{count} {count === 1 ? 'file' : 'files'} selected</p>

<style>
	p {
		margin: 0.5rem 0 0;
		color: var(--hint-color);
	}
</style>

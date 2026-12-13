<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, FileDialog, USER_CANCELED } from '@alis-is/starlight';
	let dialog: FileDialog;
	let result = $state('');

	async function choose() {
		try {
			const value = await dialog.prompt({ title: 'Choose a file', confirmText: 'Attach' });
			result = value[0].name;
		} catch (error) {
			if (error !== USER_CANCELED) throw error;
		}
	}
</script>

<Button label="Choose file" onclick={choose} />
<FileDialog bind:this={dialog} />
{#if result}<p role="status">{result}</p>{/if}

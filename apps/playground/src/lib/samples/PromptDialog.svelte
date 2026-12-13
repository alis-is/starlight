<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, PromptDialog, USER_CANCELED } from '@alis-is/starlight';
	let dialog: PromptDialog;
	let result = $state('');

	async function choose() {
		try {
			const value = await dialog.prompt<string>({
				title: 'Project name',
				value: result,
				rules: [(name: string) => !!name.trim() || 'Enter a name']
			});
			result = value;
		} catch (error) {
			if (error !== USER_CANCELED) throw error;
		}
	}
</script>

<Button label="Rename project" onclick={choose} />
<PromptDialog bind:this={dialog} />
{#if result}<p role="status">{result}</p>{/if}

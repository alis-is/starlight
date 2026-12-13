<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, SelectDialog, USER_CANCELED } from '@alis-is/starlight';
	let dialog: SelectDialog;
	let result = $state('');

	async function choose() {
		try {
			const value = await dialog.prompt<string>({
				title: 'Choose a planet',
				options: ['Venus', 'Earth', 'Mars']
			});
			result = value;
		} catch (error) {
			if (error !== USER_CANCELED) throw error;
		}
	}
</script>

<Button label="Choose planet" onclick={choose} />
<SelectDialog bind:this={dialog} />
{#if result}<p role="status">{result}</p>{/if}

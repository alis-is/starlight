<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, ConfirmDialog, USER_CANCELED } from '@alis-is/starlight';
	let dialog: ConfirmDialog;
	let result = $state('');

	async function archive() {
		try {
			await dialog.requestConfirmation({
				title: 'Archive project?',
				message: 'You can restore this project later.',
				confirmText: 'Archive',
				onsubmit: async () => {
					await new Promise((resolve) => setTimeout(resolve, 800));
				}
			});
			result = 'Project archived';
		} catch (error) {
			if (error !== USER_CANCELED) throw error;
			result = 'Project kept';
		}
	}
</script>

<Button label="Archive project" onclick={archive} />
<ConfirmDialog bind:this={dialog} />
{#if result}<p role="status">{result}</p>{/if}

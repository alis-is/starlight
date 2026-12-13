<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button } from '@alis-is/starlight';
	import { tick } from 'svelte';
	// Install the optional @xterm/xterm and @xterm/addon-fit peers.
	import TerminalDialog from '@alis-is/starlight/dialogs/Terminal.svelte';

	let dialog = $state<ReturnType<typeof TerminalDialog>>();

	async function showBuildLog() {
		if (!dialog) return;
		void dialog.show({ title: 'Build log', close_text: 'Done' });
		await tick();
		await dialog.clear();
		await dialog.write('Building site…\n12 pages generated\n\x1b[32mBuild complete\x1b[0m\n');
	}
</script>

<Button type="button" label="View build log" style="--button-width: auto" onclick={showBuildLog} />
<TerminalDialog
	bind:this={dialog}
	--terminal-dialog-width="36rem"
	--terminal-dialog-height="min(28rem, 80vh)"
/>

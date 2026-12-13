<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { AlertDialog, Button } from '@alis-is/starlight';
	let dialog: AlertDialog;
</script>

<Button
	label="Show alert"
	onclick={() =>
		dialog.alert({ title: 'Export complete', message: 'Your observation log is ready.' })}
/>
<AlertDialog bind:this={dialog} />

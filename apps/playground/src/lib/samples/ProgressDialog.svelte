<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { onDestroy } from 'svelte';
	import { ProgressDialog, Button } from '@alis-is/starlight';
	let dialog: ProgressDialog;
	let timer: ReturnType<typeof setInterval>;

	function start() {
		clearInterval(timer);
		let progress = 0;
		dialog.show({ title: 'Preparing export', message: 'Collecting observations…' });
		timer = setInterval(() => {
			progress += 10;
			if (progress > 100) {
				clearInterval(timer);
				dialog.hide();
			} else dialog.updateProgress({ progress });
		}, 150);
	}

	onDestroy(() => clearInterval(timer));
</script>

<Button label="Start export" onclick={start} />
<ProgressDialog bind:this={dialog} />

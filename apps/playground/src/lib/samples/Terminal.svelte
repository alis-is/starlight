<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button } from '@alis-is/starlight';
	import { onMount } from 'svelte';
	// Install the optional @xterm/xterm and @xterm/addon-fit peers.
	import Terminal from '@alis-is/starlight/components/Terminal.svelte';

	let terminal = $state<ReturnType<typeof Terminal>>();

	onMount(() => {
		terminal?.write('Task log ready\n');
	});

	function writeLine() {
		terminal?.write(`[${new Date().toLocaleTimeString()}] Task complete\n`);
	}
</script>

<div class="task-log">
	<Terminal
		bind:this={terminal}
		options={{ convertEol: true, disableStdin: true }}
		--terminal-height="12rem"
	/>
	<div class="actions">
		<Button type="button" label="Add log entry" onclick={writeLine} />
		<Button type="button" label="Clear" variant="secondary" onclick={() => terminal?.clear()} />
	</div>
</div>

<style>
	.task-log {
		display: grid;
		gap: var(--spacing);
		width: 100%;
		min-width: 0;
	}

	.actions {
		--button-width: auto;
		display: flex;
		flex-wrap: wrap;
		gap: var(--spacing);
	}
</style>

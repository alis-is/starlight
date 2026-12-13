<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, CustomDialog, Input, Toggle } from '@alis-is/starlight';

	let open = $state(false);
	let result = $state('');
	let offline = $state(false);

	async function save(data: FormData, signal: AbortSignal) {
		// Simulate a request. Pass signal to fetch when connecting a real API.
		await new Promise((resolve) => setTimeout(resolve, 800));
		if (signal.aborted) return;
		if (offline) throw new Error('You’re offline. Reconnect and try again.');
		result = 'Saved ' + data.get('name');
	}
</script>

<Button label="Create project" onclick={() => (open = true)} />
<CustomDialog bind:open title="New project" onsubmit={save}>
	<Input label="Project name" name="name" required />
	<Toggle label="Work offline" bind:checked={offline} />
</CustomDialog>
{#if result}<p role="status">{result}</p>{/if}

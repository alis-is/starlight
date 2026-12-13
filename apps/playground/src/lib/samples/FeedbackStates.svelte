<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { onDestroy } from 'svelte';
	import { Alert, Button, EmptyState } from '@alis-is/starlight';

	let phase = $state<'empty' | 'loading' | 'error' | 'ready'>('empty');
	let timer: ReturnType<typeof setTimeout>;
	function load() {
		const retry = phase === 'error';
		phase = 'loading';
		timer = setTimeout(() => (phase = retry ? 'ready' : 'error'), 900);
	}
	function reset() {
		clearTimeout(timer);
		phase = 'empty';
	}
	onDestroy(() => clearTimeout(timer));
</script>

<div class="panel">
	{#if phase === 'ready'}
		<Alert variant="success" title="Three observations imported" dismissible ondismiss={reset}>
			Andromeda, Orion and the Pleiades are in your log.
		</Alert>
	{:else if phase === 'loading'}
		<EmptyState variant="loading" title="Reading the archive…">
			<Button type="button" variant="secondary" label="Cancel" onclick={reset} />
		</EmptyState>
	{:else if phase === 'error'}
		<EmptyState
			variant="error"
			title="Archive unavailable"
			description="Your log is unchanged. Check the connection and try again."
		>
			<Button type="button" label="Retry import" onclick={load} />
		</EmptyState>
	{:else}
		<EmptyState
			title="Your log is empty"
			description="Import the sample archive to try a failed request and retry it."
		>
			<Button type="button" label="Import archive" onclick={load} />
		</EmptyState>
	{/if}
</div>

<style>
	.panel {
		width: min(100%, 28rem);
		--button-width: auto;
	}
</style>

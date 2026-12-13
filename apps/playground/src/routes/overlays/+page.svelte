<script lang="ts">
	import Showcase from '#lib/Showcase.svelte';
	import SampleSections from '#lib/SampleSections.svelte';
	import { onMount, tick } from 'svelte';
	import { Button } from '@alis-is/starlight';
	import type DialogExamples from './DialogExamples.svelte';

	let Dialogs = $state.raw<typeof DialogExamples>();
	let dialogs = $state.raw<ReturnType<typeof DialogExamples>>();
	let dialogResult = $state('');
	let pending = $state('');
	let ready = $state(false);
	onMount(() => {
		ready = true;
	});

	async function open(name: string) {
		if (pending) return;
		if (!Dialogs && !import.meta.env.SSR) {
			pending = name;
			try {
				Dialogs = (await import('./DialogExamples.svelte')).default;
				await tick();
			} catch {
				dialogResult = 'Could not load dialogs. Try again.';
				return;
			} finally {
				pending = '';
			}
		}
		await dialogs?.show(name);
	}
</script>

<div class="demo-page">
	<h1>Overlays</h1>
	<Showcase
		id="dialogs"
		title="Dialogs"
		names={[
			'AlertDialog',
			'ConfirmDialog',
			'PromptDialog',
			'SelectDialog',
			'FileDialog',
			'CustomDialog'
		]}
	>
		<div class="row" inert={!ready} aria-hidden={!ready}>
			{#each ['Alert', 'Confirm', 'Prompt', 'Select', 'File', 'Custom', 'Async'] as name (name)}
				<Button
					variant="secondary"
					label={name}
					aria-busy={pending === name}
					onclick={() => open(name)}
				/>
			{/each}
		</div>
		<p class="result" aria-live="polite">
			Result · <span data-testid="dialog-result">{pending ? 'Loading…' : dialogResult || '—'}</span>
		</p>
	</Showcase>
	<SampleSections names={['ProgressDialog', 'Overlay', 'GuardedDialog', 'Drawer']} />
</div>

{#if Dialogs}<Dialogs bind:this={dialogs} bind:dialogResult />{/if}

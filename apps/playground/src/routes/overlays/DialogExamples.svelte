<script lang="ts">
	import { tick } from 'svelte';
	import {
		Button,
		AlertDialog,
		ConfirmDialog,
		CustomDialog,
		Input,
		Select,
		Textarea,
		Toggle,
		FileDialog,
		PromptDialog,
		SelectDialog
	} from '@alis-is/starlight';

	let alertDialog = $state.raw<AlertDialog>();
	let confirmDialog = $state.raw<ConfirmDialog>();
	let fileDialog = $state.raw<FileDialog>();
	let promptDialog = $state.raw<PromptDialog>();
	let selectDialog = $state.raw<SelectDialog>();

	let { dialogResult = $bindable('') }: { dialogResult: string } = $props();
	let active = $state('');

	export async function show(name: string) {
		active = name;
		await tick();
		switch (name) {
			case 'Alert':
				return doAlert();
			case 'Confirm':
				return doConfirm();
			case 'File':
				return doFile();
			case 'Prompt':
				return doPrompt();
			case 'Select':
				return doSelect();
			case 'Custom':
				return doCustom();
			case 'Async':
				testFailure = false;
				logName = '';
				savingOpen = true;
		}
	}
	const types = ['Planet', 'Star', 'Galaxy', 'Nebula'].map((label) => ({ label, value: label }));
	const newObservation = () => ({ name: '', type: types[0], notes: '', favorite: false });
	let draft = $state(newObservation());
	let customOpen = $state(false);
	let savingOpen = $state(false);
	let testFailure = $state(false);
	let logName = $state('');

	async function simulateSave(data: FormData, signal: AbortSignal) {
		await new Promise((resolve) => setTimeout(resolve, 850));
		if (signal.aborted) return;
		if (testFailure) throw new Error('Save failed. Turn off “Simulate a failure” and retry.');
		dialogResult = 'Saved ' + data.get('log');
	}

	function doCustom() {
		draft = newObservation();
		customOpen = true;
	}

	function saveObservation(event: SubmitEvent) {
		event.preventDefault();
		const name = draft.name.trim();
		if (!name) return;
		dialogResult = [name, draft.type.label, draft.favorite && 'Favorite', draft.notes.trim()]
			.filter(Boolean)
			.join(' · ');
		customOpen = false;
	}

	async function doAlert() {
		await alertDialog!.alert({
			title: 'Export complete',
			message: 'Your observation log has been saved as a CSV file.'
		});
		dialogResult = 'alert closed';
	}
	async function doConfirm() {
		try {
			await confirmDialog!.requestConfirmation({
				title: 'Delete observation?',
				confirmText: 'Delete',
				message: 'This observation and its notes will be permanently deleted.',
				destructive: true
			});
			dialogResult = 'confirmed';
		} catch {
			dialogResult = 'cancelled';
		}
	}
	async function doFile() {
		try {
			const files = await fileDialog!.prompt({
				title: 'Attach observation log',
				hint: 'Drop a file here or click to browse.',
				confirmText: 'Attach'
			});
			dialogResult = files[0].name;
		} catch {
			dialogResult = 'attachment cancelled';
		}
	}
	async function doPrompt() {
		try {
			const value = await promptDialog!.prompt<string>({
				title: 'Your name?',
				placeholder: 'Enter your name',
				value: ''
			});
			dialogResult = `prompt: ${value}`;
		} catch {
			dialogResult = 'prompt cancelled';
		}
	}
	async function doSelect() {
		try {
			const value = await selectDialog!.prompt<string>({
				title: 'Choose a destination',
				message: 'Select a destination from the list.',
				options: [
					{ label: 'Mars', value: 'mars' },
					{ label: 'Europa', value: 'europa' }
				]
			});
			dialogResult = `destination: ${value}`;
		} catch {
			dialogResult = 'selection cancelled';
		}
	}
</script>

{#if active === 'Alert'}<AlertDialog bind:this={alertDialog} />
{:else if active === 'Confirm'}<ConfirmDialog bind:this={confirmDialog} />
{:else if active === 'Prompt'}<PromptDialog bind:this={promptDialog} />
{:else if active === 'File'}<FileDialog bind:this={fileDialog} />
{:else if active === 'Select'}<SelectDialog bind:this={selectDialog} />
{:else if active === 'Custom'}
	<CustomDialog
		bind:open={customOpen}
		title="New observation"
		ondismiss={() => (dialogResult = 'observation cancelled')}
	>
		<form id="observation" onsubmit={saveObservation}>
			<Input
				label="Object name"
				placeholder="e.g. Jupiter"
				bind:value={draft.name}
				required
				clearable
			/>
			<Select label="Object type" options={types} bind:value={draft.type} />
			<Textarea
				label="Notes (optional)"
				placeholder="What did you see?"
				rows={2}
				bind:value={draft.notes}
			/>
			<Toggle label="Add to favorites" bind:checked={draft.favorite} />
		</form>

		{#snippet actions({ close })}
			<Button type="button" variant="secondary" label="Cancel" onclick={close} />
			<Button type="submit" form="observation" label="Save" disabled={!draft.name.trim()} />
		{/snippet}
	</CustomDialog>
{:else if active === 'Async'}
	<CustomDialog
		bind:open={savingOpen}
		title="Save observation log"
		message="Try saving a log or simulate a failed request to test recovery."
		onsubmit={simulateSave}
		ondismiss={() => (dialogResult = 'save cancelled')}
	>
		<Input
			name="log"
			bind:value={logName}
			label="Log name"
			required
			placeholder="e.g. Winter sky"
		/>
		<Toggle label="Simulate a failure" bind:checked={testFailure} />
	</CustomDialog>
{/if}

<style lang="sass">
form
	--checkbox-label-padding-left: .625rem
	display: grid
	grid-template-columns: minmax(0, 1fr)
	gap: 1rem
</style>

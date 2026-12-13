<script lang="ts">
	import {
		Button,
		Combobox,
		ConfirmDialog,
		Expander,
		FileDialog,
		Input,
		Island,
		Menu,
		NavMenu,
		NavMenuItem,
		ProgressDialog,
		Select,
		SelectDialog,
		USER_CANCELED,
		type IconDefinition,
		type MenuItem
	} from '@alis-is/starlight';
	import TerminalDialog from '@alis-is/starlight/dialogs/Terminal.svelte';

	let { legacy }: { legacy: boolean } = $props();
	let expanded = $state(false);
	let open = $state(false);
	let tools = $state(false);
	const itemLabel = $derived(open ? 'Item is open' : 'Item is closed');
	let expander = $state<Expander>();
	let confirm: ConfirmDialog;
	let catalog: SelectDialog;
	let file: FileDialog;
	let progressDialog: ProgressDialog;
	let terminal: TerminalDialog;
	let selection = $state<MenuItem>();
	let text = $state('');
	let events = $state<string[]>([]);
	const icon: IconDefinition = { id: 'las-home', family: 'la' };
	const options = [{ label: 'Alpine', value: 'alpine' }];
	const record = (event: string) => events.push(event);
	const onSelect = (item: MenuItem) => record(`select ${item.value}`);
	const onSuggest = (item: MenuItem) => record(`suggest ${item.value}`);
	const onDeprecated = () => record('deprecated callback');
	const onMenuAction = () => record('menu action');

	async function ask() {
		const options = { title: 'Review choice', confirmText: 'Approve choice' };
		await (legacy ? confirm.request_confirmation(options) : confirm.requestConfirmation(options));
		record('confirmed');
	}

	async function chooseTarget() {
		const target = await catalog.prompt<string>({
			title: 'Choose a target',
			options: Array.from({ length: 250 }, (_, i) => 'Target ' + (i + 1))
		});
		record(target);
	}

	async function chooseFile() {
		try {
			await file.prompt({
				title: 'Review file',
				label: 'File label',
				...(legacy
					? { no_label: true, confirm_text: 'Attach file', cancel_text: 'Discard file' }
					: { noLabel: true, confirmText: 'Attach file', cancelText: 'Discard file' })
			});
		} catch (error) {
			if (error !== USER_CANCELED) throw error;
			record('canceled');
		}
	}

	function updateProgress() {
		if (legacy) progressDialog.update_progress({ progress: 50 });
		else progressDialog.updateProgress({ progress: 50 });
	}

	async function showTerminal() {
		const closed = terminal.show({
			title: 'Terminal review',
			...(legacy ? { allow_close: false } : { allowClose: false })
		});
		if (legacy) await terminal.update_context({ allow_close: true, close_text: 'Leave terminal' });
		else await terminal.updateContext({ allowClose: true, closeText: 'Leave terminal' });
		await closed;
		record('terminal closed');
	}
</script>

{#snippet heading({ title }: { title?: string })}
	{title} heading
{/snippet}

{#snippet toolsIcon()}<span aria-hidden="true">Tools icon</span>{/snippet}

{#snippet menuTrigger({ toggle }: { toggle: () => void })}
	<button type="button" onclick={toggle}>Open custom menu</button>
{/snippet}

{#snippet menuOption({ item, select }: { item: MenuItem; select: () => void })}
	<button type="button" onclick={select}>Choose {item.label}</button>
{/snippet}

{#snippet progress({ progress }: { progress: number | 'indeterminate' })}
	<p>{progress}% done</p>
	<button type="button" onclick={updateProgress}>Advance progress</button>
	<button type="button" onclick={() => progressDialog.hide()}>Dismiss progress</button>
{/snippet}

<NavMenu
	title="Browse"
	bind:expanded
	onexpand={(value) => record(`navigation ${value}`)}
	items={[
		{
			label: 'Open item',
			icon,
			...(legacy ? { click: () => record('item') } : { onclick: () => record('item') })
		}
	]}
/>

<main style:margin-inline-start="16rem">
	{#if legacy}
		<Expander
			bind:this={expander}
			bind:is_open={open}
			header_title={heading}
			title="Details"
			onchange={(value) => record(`expander ${value}`)}
		>
			Content
		</Expander>
	{:else}
		<Expander
			bind:this={expander}
			bind:isOpen={open}
			headerTitle={heading}
			title="Details"
			onchange={(value) => record(`expander ${value}`)}
		>
			Content
		</Expander>
	{/if}
	<Island
		bind:isOpen={tools}
		{...legacy ? { island_icon: toolsIcon } : { icon: toolsIcon }}
		onchange={(value) => record(`island ${value}`)}
	>
		Tools
	</Island>
	<NavMenuItem
		{...legacy
			? { text: itemLabel, isDisabled: tools, icon_info: icon }
			: { label: itemLabel, disabled: tools, icon }}
	/>
	<Input label="Title" {...legacy ? { no_label: open } : { noLabel: open }} />
	<Button
		{...legacy ? { text: 'Expand details' } : { label: 'Expand details' }}
		onclick={() => expander?.open()}
	/>
	<button type="button" onclick={() => (expanded = open = tools = false)}>Reset bindings</button>
	<Menu
		items={[
			{
				...options[0],
				...(legacy ? { click: onMenuAction } : { onclick: onMenuAction, click: onDeprecated })
			}
		]}
		{...legacy
			? { menu_button: menuTrigger, menu_item: menuOption }
			: { menuButton: menuTrigger, menuItem: menuOption }}
		onselect={(item) => record(`menu ${item.value}`)}
	/>
	<Select
		label="Select color"
		{options}
		bind:value={selection}
		{...legacy ? { onselected: onSelect } : { onselect: onSelect, onselected: onDeprecated }}
	/>
	<Combobox
		label="Suggest color"
		{options}
		bind:value={text}
		{...legacy ? { onselected: onSuggest } : { onselect: onSuggest, onselected: onDeprecated }}
	/>
	<button type="button" onclick={ask}>Request confirmation</button>
	<button type="button" onclick={chooseFile}>Choose file</button>
	<button type="button" onclick={() => progressDialog.show({ title: 'File progress' })}>
		Show progress
	</button>
	<button type="button" onclick={showTerminal}>Show terminal</button>
	<button type="button" onclick={chooseTarget}>Choose target</button>
	<SelectDialog bind:this={catalog} />
	<ConfirmDialog bind:this={confirm} />
	<FileDialog bind:this={file} />
	<ProgressDialog
		bind:this={progressDialog}
		{...legacy ? { progress_bar: progress } : { progressBar: progress }}
	/>
	<TerminalDialog bind:this={terminal} />
	<output data-testid="bindings">
		{[expanded, open, tools, selection?.value, text].join(',')}
	</output>
	<output data-testid="events">{events.join(', ')}</output>
</main>

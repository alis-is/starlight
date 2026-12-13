<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, CommandPalette, type CommandPaletteCommand } from '@alis-is/starlight';

	const commands: readonly CommandPaletteCommand[] = [
		{ value: 'project', label: 'Open project', group: 'Workspace', keywords: ['navigate', 'home'] },
		{ value: 'invite', label: 'Invite a teammate', group: 'Workspace', disabled: true },
		{
			value: 'notes',
			label: 'Open café notes',
			group: 'Documents',
			description: 'Continue the team’s meeting notes',
			keywords: ['minutes', 'recap'],
			shortcut: { key: 'F2' }
		},
		{ value: 'draft', label: 'Create draft', group: 'Documents', keywords: ['new', 'document'] }
	];
	let selected = $state('');
</script>

<CommandPalette
	{commands}
	label="Workspace commands"
	shortcut={{ key: 'p', mod: true, shift: true }}
	onselect={(command) => (selected = command.label)}
>
	{#snippet trigger({ open, show, shortcut })}
		<Button
			label="Open commands"
			aria-haspopup="dialog"
			aria-expanded={open}
			aria-keyshortcuts={shortcut}
			onclick={show}
		/>
	{/snippet}
</CommandPalette>

<p role="status">{selected ? `${selected} selected` : 'Choose a workspace command'}</p>

<style>
	p {
		margin: 0;
		color: var(--hint-color);
		font-size: 0.875rem;
	}
</style>

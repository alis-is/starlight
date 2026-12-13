<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { ContextMenu } from '@alis-is/starlight';

	let pinned = $state(false);
	let archived = $state(false);
</script>

<ContextMenu
	label="Observation actions"
	items={[
		{ label: pinned ? 'Unpin' : 'Pin', value: 'pin', disabled: archived },
		{ label: archived ? 'Restore' : 'Archive', value: 'archive' }
	]}
	onselect={({ value }) => {
		if (value === 'pin') pinned = !pinned;
		else {
			archived = !archived;
			pinned = false;
		}
	}}
>
	<div class="observation">
		<strong>Perseid observations</strong>
		<span aria-live="polite">{archived ? 'Archived' : pinned ? 'Pinned' : 'In notebook'}</span>
	</div>
</ContextMenu>
<small>Right-click, press and hold, or use Shift+F10.</small>

<style>
	.observation {
		display: grid;
		gap: 0.3rem;
		padding: 1rem 1.5rem;
		border-radius: var(--border-radius);
		border: 1px solid var(--sl-border);
		background: var(--box-background-color);
		cursor: context-menu;
		user-select: none;
	}
	span,
	small {
		color: var(--hint-color);
		font-size: 0.875rem;
	}
</style>

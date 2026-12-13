<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, TreeView, type TreeViewItem } from '@alis-is/starlight';

	const items: TreeViewItem[] = [
		{
			value: 'guides',
			label: 'Guides',
			children: [
				{ value: 'setup', label: 'Getting started' },
				{
					value: 'reference',
					label: 'Reference',
					children: [
						{ value: 'themes', label: 'Themes' },
						{ value: 'tokens', label: 'Tokens' }
					]
				}
			]
		},
		{
			value: 'assets',
			label: 'Assets',
			children: [{ value: 'icons', label: 'Icons' }]
		},
		{ value: 'readme', label: 'README' },
		{ value: 'archive', label: 'Archive', disabled: true }
	];
	let value = $state<string>();
	let expanded = $state(['guides']);
	let opened = $state('');
</script>

<div class="files">
	<TreeView
		{items}
		bind:value
		bind:expanded
		label="Project files"
		onactivate={(item) => (opened = item.label)}
	/>
	<Button type="button" variant="secondary" label="Collapse all" onclick={() => (expanded = [])} />
	<p role="status">
		{opened ? `Opened ${opened}` : value ? `Selected: ${value}` : 'Select a file'}
	</p>
</div>

<style>
	.files {
		display: grid;
		gap: 0.75rem;
		inline-size: min(100%, 22rem);
	}
	p {
		margin: 0;
		color: var(--hint-color);
		font-size: 0.875rem;
	}
</style>

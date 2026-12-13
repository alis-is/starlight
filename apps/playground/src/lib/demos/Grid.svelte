<script lang="ts">
	import {
		Button,
		Input,
		DataGrid,
		type DataGridColumn,
		type DataGridVirtualOptions
	} from '@alis-is/starlight';
	type Person = { id: number; name: string; role: string; age: number };
	const people: Person[] = [
		{ id: 1, name: 'Ada Lovelace', role: 'Engineer', age: 36 },
		{ id: 2, name: 'Alan Turing', role: 'Researcher', age: 41 },
		{ id: 3, name: 'Grace Hopper', role: 'Admiral', age: 85 },
		{ id: 4, name: 'Katherine Johnson', role: 'Mathematician', age: 101 }
	];
	const columns: DataGridColumn<Person>[] = [
		{ key: 'name', label: 'Name', width: 'minmax(11rem, 1fr)', sortable: true, filterable: true },
		{ key: 'role', label: 'Role', width: 'minmax(10rem, 1fr)', sortable: true, filterable: true },
		{ key: 'age', label: 'Age', width: '6.5rem', sortable: true, align: 'right' }
	];
	let gridFilter = $state('');
	let selected = $state<Person[]>([]);
	let useLargeDataset = $state(false);
	const virtual: DataGridVirtualOptions = { height: 320, rowHeight: 44 };
	const gridPeople = $derived(
		useLargeDataset
			? [
					...people,
					...Array.from({ length: 10_000 - people.length }, (_, i) => {
						const id = i + people.length + 1;
						return {
							id,
							name: `Person ${String(id).padStart(5, '0')}`,
							role: people[i % people.length].role,
							age: 20 + (id % 75)
						};
					})
				]
			: people
	);

	function toggleDataset() {
		useLargeDataset = !useLargeDataset;
		if (!useLargeDataset) selected = selected.filter((person) => person.id <= people.length);
	}
</script>

<div class="row margin-bottom">
	<Button
		text={useLargeDataset ? 'Show 4 people' : 'Show 10,000 people'}
		type="button"
		variant="secondary"
		onclick={toggleDataset}
	/>
	<Input label="Filter" clearable placeholder="Search people…" bind:value={gridFilter} />
</div>
<div class="boxed">
	<DataGrid
		data={gridPeople}
		{columns}
		filter={gridFilter}
		selectMode="multiple"
		rowKey={(p) => p.id}
		bind:selected
		class="people-grid"
		virtual={useLargeDataset ? virtual : undefined}
	>
		{#snippet selectionToolbar({ clearSelection })}
			<Button text="Clear selection" type="button" variant="ghost" onclick={clearSelection} />
		{/snippet}
	</DataGrid>
</div>

<style lang="sass">
:global(.people-grid:not(.virtualized))
	// Show the sticky header and three complete rows at either spacing scale.
	--row-height: calc(1lh + 2 * var(--spacing))
	max-height: calc(4 * (var(--row-height) + 1px))

	@media (pointer: coarse)
		max-height: calc(4 * (max(var(--row-height), var(--sl-touch-target)) + 1px))
</style>

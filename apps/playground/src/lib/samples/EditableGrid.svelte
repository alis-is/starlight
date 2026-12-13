<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { DataGrid, Input, type DataGridColumn } from '@alis-is/starlight';

	type Supply = { id: number; name: string; quantity: number; bin: string; supplier: string };
	const names = ['Notebook', 'Pencil', 'Folder', 'Marker', 'Envelope'];
	const suppliers = ['Northline Paper', 'Forma Supply', 'Level Works'];
	let inventory = $state<Supply[]>(
		Array.from({ length: 150 }, (_, index) => ({
			id: index + 1,
			name: `${names[index % names.length]} ${index + 1}`,
			quantity: 10 + ((index * 7) % 46),
			bin: `A${(index % 9) + 1}`,
			supplier: suppliers[index % suppliers.length]
		}))
	);
	const columns: DataGridColumn<Supply>[] = [
		{
			key: 'name',
			label: 'Supply',
			sortable: true,
			filterable: true,
			hideable: false,
			width: '8rem'
		},
		{
			key: 'quantity',
			label: 'Quantity',
			sortable: true,
			align: 'right',
			width: '7.5rem',
			editable: {
				parse: (draft) => (draft.trim() ? Number(draft) : NaN),
				validate: (value) =>
					typeof value === 'number' && Number.isInteger(value) && value >= 0
						? true
						: 'Enter a whole number of 0 or more.'
			}
		},
		{ key: 'bin', label: 'Storage bin', editable: true, width: '8rem' },
		{ key: 'supplier', label: 'Supplier', width: '11rem' }
	];
	let filter = $state('');
</script>

<div class="inventory">
	<Input label="Filter supplies" placeholder="Search inventory…" clearable bind:value={filter} />
	<p>
		Double-click a quantity or storage bin, or focus it and press Enter. Press Enter or Tab to save,
		or Esc to cancel.
	</p>
	<div class="table">
		<DataGrid
			data={inventory}
			{columns}
			{filter}
			rowKey={(row) => row.id}
			virtual={{ rowHeight: 48, height: 240 }}
			selectMode="multiple"
			keyboardShortcuts
			resizable
			stickyFirstColumn
			columnVisibility
			columnReordering
			preferencesKey="editable-inventory-v1"
			oncelledit={({ row, column, value }) => {
				if (column.key === 'quantity' && typeof value === 'number') row.quantity = value;
				if (column.key === 'bin' && typeof value === 'string') row.bin = value;
			}}
		/>
	</div>
</div>

<style>
	.inventory {
		display: grid;
		width: 100%;
		min-width: 0;
		gap: var(--spacing);
	}

	.table {
		min-width: 0;
	}

	p {
		margin: 0;
		color: var(--hint-color);
		font-size: 0.875rem;
	}
</style>

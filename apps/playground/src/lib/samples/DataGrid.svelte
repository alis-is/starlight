<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { DataGrid, Input, type DataGridColumn } from '@alis-is/starlight';

	type StockItem = { id: number; supply: string; stock: number; reorder: number; bin: string };

	const supplies = ['Notebook', 'Pencil', 'Folder', 'Marker', 'Envelope'];
	const inventory: StockItem[] = Array.from({ length: 250 }, (_, index) => ({
		id: index + 1,
		supply: `${supplies[index % supplies.length]} ${index + 1}`,
		stock: (index * 7) % 40,
		reorder: (index % 4) * 5 + 5,
		bin: `Aisle ${(index % 6) + 1}, bin ${(index % 24) + 1}`
	}));
	const columns: DataGridColumn<StockItem>[] = [
		{ key: 'supply', label: 'Supply', sortable: true, filterable: true, width: '10rem' },
		{ key: 'stock', label: 'In stock', sortable: true, align: 'right', width: '8rem' },
		{ key: 'reorder', label: 'Reorder at', sortable: true, align: 'right', width: '10rem' },
		{ key: 'bin', label: 'Storage bin', width: '12rem', resizable: false }
	];

	let filter = $state('');
</script>

<div class="inventory">
	<Input label="Filter supplies" placeholder="Search inventory…" clearable bind:value={filter} />
	<p>Drag a column divider or press F2 on a column header to resize.</p>
	<DataGrid
		data={inventory}
		{columns}
		{filter}
		rowKey={(item) => item.id}
		virtual={{ rowHeight: 48, height: 240 }}
		selectMode="multiple"
		resizable
		stickyFirstColumn
		keyboardShortcuts
	/>
</div>

<style>
	.inventory {
		display: grid;
		gap: var(--spacing);
		width: 100%;
		min-width: 0;
	}

	p {
		margin: 0;
		color: var(--hint-color);
		font-size: 0.875rem;
	}
</style>

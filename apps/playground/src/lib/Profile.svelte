<script lang="ts">
	import { untrack } from 'svelte';
	import DataGrid, { type DataGridColumn } from '../../../../src/lib/components/DataGrid.svelte';
	import DatePicker from '../../../../src/lib/components/DatePicker.svelte';
	import Form from '../../../../src/lib/components/Form.svelte';
	import FormField from '../../../../src/lib/components/FormField.svelte';
	import Input from '../../../../src/lib/components/Input.svelte';
	import List from '../../../../src/lib/components/List.svelte';
	import Select from '../../../../src/lib/components/Select.svelte';
	import type { FieldValidator } from '../../../../src/lib/internal/form-context.ts';

	let { kind, count }: { kind: string; count: number } = $props();
	const size = untrack(() => count);
	const rows = Array.from({ length: size }, (_, index) => ({
		id: size - index,
		name: `${index % 10 === 0 ? 'Match' : 'Other'} ${size - index}`,
		role: index % 2 === 0 ? 'Engineer' : 'Researcher'
	}));
	const fields = [
		'Workspace address',
		'Contact name',
		'Contact email',
		'Organization',
		...Array.from({ length: 36 }, (_, index) => `Additional contact ${index + 1}`)
	];
	const columns: DataGridColumn<(typeof rows)[number]>[] = [
		{ key: 'id', label: 'ID', sortable: true, width: '6rem' },
		{ key: 'name', label: 'Name', filterable: true },
		{ key: 'role', label: 'Role' }
	];
	const virtual = { rowHeight: 48, height: 360, overscan: 4 };
	const validate: FieldValidator = (value) =>
		String(value).length < 2 ? 'Enter at least two characters.' : undefined;
	const options = rows.map(({ id, name }) => ({ value: String(id), label: name }));
	let items = $state(rows.map((row) => row.name));
	let filter = $state('');
	let selected = $state<(typeof rows)[number][]>([]);
</script>

{#if kind === 'Form'}
	<Form validateOn="input">
		{#each fields as label, index (label)}
			<FormField name={`field-${index}`} {validate}>
				{#snippet children(field)}
					<Input {...field.input} {label} />
				{/snippet}
			</FormField>
		{/each}
	</Form>
{:else if kind === 'DatePicker'}
	<DatePicker label="Appointment date" defaultValue="2026-06-15" />
{:else if kind === 'Select'}
	<Select label="Project" {options} searchable />
{:else if kind === 'List'}
	<List
		{items}
		onremove={(_, index) => (items = items.filter((_, position) => position !== index))}
	/>
{:else}
	<label>Filter <input type="search" bind:value={filter} /></label>
	<DataGrid
		data={rows}
		{columns}
		{filter}
		rowKey={(row) => row.id}
		selectMode="multiple"
		bind:selected
		virtual={kind === 'Virtual DataGrid' ? virtual : undefined}
	/>
	<output hidden data-selected-count={selected.length}></output>
{/if}

<style>
	:global(body) {
		max-width: 720px;
		margin: 20px;
	}

	:global(.sl-data-grid),
	:global(.sl-list-items) {
		max-height: 360px;
	}
</style>

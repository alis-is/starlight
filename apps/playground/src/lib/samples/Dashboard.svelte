<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { DataGrid, ProgressBar, SegmentedControl } from '@alis-is/starlight';

	let period = $state('week');
	const reports = [
		{ site: 'North ridge', week: 16, month: 58, capacity: 20 },
		{ site: 'Pine valley', week: 8, month: 41, capacity: 12 },
		{ site: 'Summit', week: 9, month: 38, capacity: 16 }
	];
	const data = $derived(
		reports.map((row) => ({
			site: row.site,
			visits: period === 'week' ? row.week : row.month,
			capacity: period === 'week' ? row.capacity : row.capacity * 4
		}))
	);
	const visits = $derived(data.reduce((sum, row) => sum + row.visits, 0));
	const capacity = $derived(data.reduce((sum, row) => sum + row.capacity, 0));
</script>

<div class="dashboard">
	<header>
		<strong>Site activity</strong>
		<SegmentedControl
			label="Reporting period"
			bind:value={period}
			options={[
				{ label: 'Week', value: 'week' },
				{ label: 'Month', value: 'month' }
			]}
		/>
	</header>
	<div class="totals" aria-live="polite">
		<div><small>Reservations</small><b>{visits}</b></div>
		<div><small>Open places</small><b>{capacity - visits}</b></div>
	</div>
	<ProgressBar message="Occupancy" progress={visits} total={capacity} />
	<DataGrid
		{data}
		rowKey={(row) => row.site}
		columns={[
			{ key: 'site', label: 'Location', sortable: true },
			{ key: 'visits', label: 'Booked', align: 'right', sortable: true },
			{ key: 'capacity', label: 'Places', align: 'right', sortable: true }
		]}
	/>
</div>

<style>
	.dashboard {
		display: grid;
		width: 100%;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.25rem;
	}
	header,
	.totals {
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.75rem;
	}
	.totals div {
		flex: 1 1 8rem;
		padding: 1rem;
		overflow-wrap: anywhere;
		background: var(--box-background-color);
		border: 1px solid var(--sl-border);
		border-radius: calc(1.4 * var(--border-radius));
	}
	.totals div:first-child {
		background: var(--accent-soft);
		border-color: color-mix(in srgb, var(--accent) 25%, var(--sl-border));
		color: var(--accent);
	}
	small {
		color: var(--sl-muted);
	}
	b {
		display: block;
		font-size: 1.875rem;
		line-height: 1.4;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.035em;
	}
</style>

<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Pagination } from '@alis-is/starlight';

	const cities = ['Oslo', 'Lisbon', 'Riga', 'Berlin', 'Tallinn', 'Paris', 'Dublin', 'Rome', 'Bern'];
	const total = 30_000;
	const perPage = 3;
	const formatNumber = new Intl.NumberFormat('en-US').format;
	let page = $state(1);
	const first = $derived((page - 1) * perPage + 1);
	const last = $derived(Math.min(first + perPage - 1, total));
	const visible = $derived(Array.from({ length: last - first + 1 }, (_, index) => first + index));
</script>

<div class="results">
	<p>Showing orders {formatNumber(first)}–{formatNumber(last)} of {formatNumber(total)}</p>
	<ul>
		{#each visible as order (order)}
			<li>Order #{formatNumber(order)} · {cities[(order - 1) % cities.length]}</li>
		{/each}
	</ul>
	<Pagination bind:page {total} {perPage} showPageEntry />
</div>

<style>
	.results {
		display: grid;
		gap: var(--spacing);
		width: 100%;
		min-width: 0;
	}

	p,
	ul {
		margin: 0;
	}

	ul {
		padding-inline-start: 1.5rem;
	}
</style>

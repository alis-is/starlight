<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { ScrollArea } from '@alis-is/starlight';

	const schedule = [
		['18:24', 'Vega', 'Lyra', 'Photometry'],
		['18:42', 'Deneb', 'Cygnus', 'Photometry'],
		['19:08', 'Altair', 'Aquila', 'Spectroscopy'],
		['19:33', 'Alpheratz', 'Andromeda', 'Photometry'],
		['19:57', 'Mirach', 'Andromeda', 'Spectroscopy'],
		['20:21', 'Almach', 'Andromeda', 'Imaging'],
		['20:46', 'Hamal', 'Aries', 'Photometry'],
		['21:12', 'Aldebaran', 'Taurus', 'Spectroscopy']
	];
</script>

<ScrollArea
	class="schedule"
	label="Telescope schedule"
	orientation="both"
	style="block-size: 11rem"
>
	<table>
		<thead>
			<tr>
				<th scope="col">Time</th><th scope="col">Target</th><th scope="col">Constellation</th><th
					scope="col"
				>
					Mode
				</th>
			</tr>
		</thead>
		<tbody>
			{#each schedule as [time, target, constellation, mode] (target)}
				<tr><td>{time}</td><th scope="row">{target}</th><td>{constellation}</td><td>{mode}</td></tr>
			{/each}
		</tbody>
	</table>
</ScrollArea>

<style>
	:global(.schedule.sl-scroll-area) {
		inline-size: min(100%, 29rem);
		border: 1px solid var(--sl-border);
		border-radius: var(--border-radius);
		background: var(--sl-surface);
	}

	table {
		min-inline-size: 34rem;
		border-collapse: collapse;
		font-size: 0.875rem;
	}

	thead {
		background: var(--box-background-color);
	}

	th,
	td {
		padding: 0.625rem max(0.875rem, var(--spacing));
		border-block-end: 1px solid var(--sl-border);
		text-align: start;
		white-space: nowrap;
	}

	th {
		font-weight: 600;
	}

	td:first-child {
		font-variant-numeric: tabular-nums;
		color: var(--sl-muted);
	}
</style>

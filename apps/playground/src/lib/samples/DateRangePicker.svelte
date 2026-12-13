<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, DateRangePicker } from '@alis-is/starlight';

	let start = $state('2026-06-26');
	let end = $state('2026-07-04');
	let submitted = $state('');

	function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		submitted = new URLSearchParams(
			[...new FormData(event.currentTarget).entries()].map(([key, value]) => [key, String(value)])
		).toString();
	}
</script>

<form class="travel" aria-label="Trip dates" onsubmit={submit}>
	<DateRangePicker
		label="Travel dates"
		startLabel="Departure date"
		endLabel="Return date"
		startName="departure"
		endName="return"
		bind:start
		bind:end
		min="2026-06-01"
		max="2027-12-31"
		disabledDate={(date) => date === '2027-01-15'}
		excludeDisabledDates
		required
	/>
	<div class="actions">
		<Button type="submit">Save trip</Button>
		<Button type="reset" variant="secondary">Reset trip</Button>
	</div>
	<span role="status" aria-label="Submitted trip">{submitted}</span>
</form>

<style>
	.travel {
		display: grid;
		gap: var(--spacing);
		width: 100%;
		max-width: 28rem;
	}

	.actions {
		--button-width: auto;
		display: flex;
		flex-wrap: wrap;
		gap: var(--spacing-f2);
	}

	[role='status'] {
		overflow-wrap: anywhere;
	}
</style>

<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, Calendar } from '@alis-is/starlight';

	let date = $state('2026-06-15');
	let submitted = $state('');

	function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		submitted = String(new FormData(event.currentTarget).get('arrival') ?? '');
	}
</script>

<form aria-label="Arrival calendar" onsubmit={submit}>
	<Calendar
		bind:value={date}
		name="arrival"
		min="2026-06-01"
		max="2027-12-31"
		disabledDate={(day) => day === '2026-06-19'}
		required
	/>
	<div class="actions">
		<Button type="submit">Save arrival</Button>
		<Button type="reset" variant="secondary">Reset calendar</Button>
	</div>
	<p>Selected date <span role="status" aria-label="Selected date">{date}</span></p>
	<span role="status" aria-label="Submitted date">{submitted}</span>
</form>

<style>
	form {
		display: grid;
		gap: var(--spacing);
		width: 100%;
		justify-items: start;
	}

	.actions {
		--button-width: auto;
		display: flex;
		flex-wrap: wrap;
		gap: var(--spacing-f2);
	}

	p {
		margin: 0;
	}
</style>

<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, DatePicker } from '@alis-is/starlight';

	let date = $state('2026-06-15');
	let submitted = $state('');

	function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		submitted = String(new FormData(event.currentTarget).get('appointment') ?? '');
	}
</script>

<div class="appointment">
	<DatePicker
		id="appointment-date"
		label="Appointment date"
		name="appointment"
		form="appointment-form"
		bind:value={date}
		min="2026-06-01"
		max="2027-12-31"
		disabledDate={(day) => day === '2026-06-19'}
		hint="Appointments are unavailable on June 19."
		required
	/>
	<form id="appointment-form" aria-label="Appointment" onsubmit={submit}>
		<Button type="submit">Save appointment</Button>
		<Button type="reset" variant="secondary">Reset appointment</Button>
	</form>
	<span role="status" aria-label="Submitted appointment">{submitted}</span>
</div>

<style>
	.appointment {
		display: grid;
		gap: var(--spacing);
		width: 100%;
		max-width: 24rem;
	}

	form {
		--button-width: auto;
		display: flex;
		flex-wrap: wrap;
		gap: var(--spacing-f2);
	}
</style>

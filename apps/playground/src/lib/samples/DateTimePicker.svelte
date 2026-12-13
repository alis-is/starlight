<script>
	import '@alis-is/starlight/core.sass';
	import { Button, DateTimePicker } from '@alis-is/starlight';

	let appointment = $state('2026-04-15T14:30');
	let submitted = $state('');
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		submitted = String(new FormData(event.currentTarget).get('appointment'));
	}}
>
	<DateTimePicker
		label="Appointment"
		name="appointment"
		bind:value={appointment}
		min="2026-04-13T09:30"
		max="2026-04-19T17:00"
		disabledDate={(day) => day === '2026-04-17'}
		locale="en-GB"
		required
	/>
	<Button type="submit" label="Book appointment" --button-width="auto" />
	<output aria-label="Booked appointment">{submitted}</output>
</form>

<style>
	form {
		display: grid;
		justify-items: start;
		gap: 0.75rem;
		width: min(100%, 24rem);
	}

	output:empty {
		display: none;
	}
</style>

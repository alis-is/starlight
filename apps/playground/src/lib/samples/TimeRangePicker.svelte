<script>
	import '@alis-is/starlight/core.sass';
	import { Button, TimeRangePicker } from '@alis-is/starlight';

	let start = $state('22:00');
	let end = $state('06:00');
	let submitted = $state('');
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		submitted = `${data.get('start')} to ${data.get('end')}`;
	}}
>
	<TimeRangePicker
		label="Quiet hours"
		startName="start"
		endName="end"
		bind:start
		bind:end
		min="20:00"
		max="08:00"
		format="24"
		minuteStep={15}
		minDuration={360}
		maxDuration={600}
		confirm
		required
	/>
	<Button type="submit" label="Save quiet hours" --button-width="auto" />
	<output aria-label="Saved quiet hours">{submitted}</output>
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

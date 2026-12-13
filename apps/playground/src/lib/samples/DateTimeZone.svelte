<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, DateTimePicker } from '@alis-is/starlight';

	const timeZones = ['America/New_York', 'Europe/London', 'Asia/Kathmandu', 'Australia/Lord_Howe'];
	let departure = $state('2026-03-08T01:45');
	let timeZone = $state(timeZones[0]);
	let disambiguation = $state<'earlier' | 'later' | 'reject'>('later');
	let saved = $state('');

	function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		const fields = new FormData(event.currentTarget);
		saved = [fields.get('departure'), fields.get('zone'), fields.get('instant')].join(' · ');
	}

	function showClockChange(value: string) {
		departure = value;
		timeZone = timeZones[0];
		saved = '';
	}
</script>

<form onsubmit={submit} onreset={() => (saved = '')}>
	<DateTimePicker
		label="Departure"
		name="departure"
		timeZoneName="zone"
		instantName="instant"
		bind:value={departure}
		bind:timeZone
		{timeZones}
		{disambiguation}
		locale="en-GB"
		format="24"
		minuteStep={15}
		confirm
		required
	/>
	<label>
		Repeated time
		<select bind:value={disambiguation}>
			<option value="earlier">Earlier occurrence</option>
			<option value="later">Later occurrence</option>
			<option value="reject">Require an unambiguous time</option>
		</select>
	</label>
	<div class="actions">
		<Button
			type="button"
			label="Spring gap"
			variant="secondary"
			onclick={() => showClockChange('2026-03-08T02:30')}
		/>
		<Button
			type="button"
			label="Fall overlap"
			variant="secondary"
			onclick={() => showClockChange('2026-11-01T01:30')}
		/>
	</div>
	<div class="actions">
		<Button type="submit" label="Save departure" />
		<Button type="reset" label="Reset departure" variant="secondary" />
	</div>
	<output aria-label="Saved departure">{saved}</output>
</form>

<style>
	form {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.75rem;
		width: min(100%, 25rem);
	}

	label {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.25rem;
		font-size: 0.875rem;
		font-weight: 600;
	}

	select {
		min-inline-size: 0;
		min-block-size: 2rem;
		padding-inline: 0.5rem;
		border: 1px solid var(--input-border-color);
		border-radius: var(--input-border-radius);
		background: var(--input-background-color);
		color: inherit;
		font: inherit;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		--button-width: auto;
	}

	output {
		overflow-wrap: anywhere;
	}

	output:empty {
		display: none;
	}
</style>

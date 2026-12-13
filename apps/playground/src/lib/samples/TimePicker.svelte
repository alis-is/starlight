<script>
	import '@alis-is/starlight/core.sass';
	import { Button, TimePicker } from '@alis-is/starlight';

	const formId = $props.id();
	let time = $state('09:15:30');
	let submitted = $state('');
</script>

<div class="demo">
	<TimePicker
		label="Reminder time"
		name="reminder"
		form={formId}
		bind:value={time}
		min="08:00:00"
		max="18:00:00"
		format="12"
		seconds
		minuteStep={5}
		required
	/>
	<form
		id={formId}
		onsubmit={(event) => {
			event.preventDefault();
			submitted = String(new FormData(event.currentTarget).get('reminder'));
		}}
		onreset={() => (submitted = '')}
	>
		<Button type="submit" label="Save reminder" --button-width="auto" />
		<Button type="reset" label="Reset reminder" variant="secondary" --button-width="auto" />
	</form>
	<output aria-label="Saved reminder">{submitted}</output>
	<div dir="rtl" data-testid="localized-time">
		<TimePicker label="وقت النشر" defaultValue="09:15" locale="ar-EG" format="24" minuteStep={15} />
	</div>
</div>

<style>
	.demo {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.75rem;
		width: min(100%, 24rem);
	}

	form {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	output:empty {
		display: none;
	}
</style>

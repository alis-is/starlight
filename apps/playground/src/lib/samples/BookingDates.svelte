<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, DatePicker, DateRangePicker } from '@alis-is/starlight';

	let arrival = $state('2028-01-31');
	let start = $state('2026-06-13');
	let end = $state('2026-06-15');
	let submitted = $state('');

	function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		const dates = new FormData(event.currentTarget);
		submitted = `${dates.get('check-in')} – ${dates.get('check-out')}`;
	}
</script>

<div class="booking-dates">
	<div dir="rtl" lang="ar">
		<DatePicker
			label="تاريخ الوصول"
			bind:value={arrival}
			locale="ar-EG"
			min="2026-01-01"
			max="2030-12-31"
			confirm
		/>
	</div>
	<form aria-label="Booking dates" onsubmit={submit}>
		<DateRangePicker
			label="Stay dates"
			startLabel="Check-in"
			endLabel="Check-out"
			startName="check-in"
			endName="check-out"
			bind:start
			bind:end
			min="2026-06-01"
			max="2027-12-31"
			minDays={3}
			maxDays={10}
			disabledDate={(day) => day === '2026-06-19'}
			excludeDisabledDates
			confirm
			required
			hint="Choose 3 to 10 days, including check-in and check-out. June 19 is unavailable."
		/>
		<Button type="submit">Save dates</Button>
		<span role="status" aria-label="Submitted dates">{submitted}</span>
	</form>
</div>

<style>
	.booking-dates,
	form {
		display: grid;
		gap: var(--spacing);
	}

	.booking-dates {
		inline-size: min(100%, 28rem);
	}

	form {
		--button-width: auto;
		justify-items: start;
	}
</style>

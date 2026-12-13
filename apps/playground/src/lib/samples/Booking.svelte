<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { DateRangePicker, TimePicker, NumberInput, Button, Badge } from '@alis-is/starlight';

	let start = $state('');
	let end = $state('');
	let guests = $state<number | null>(2);
	let arrival = $state('18:30');
	let reviewed = $state('');
	const nights = $derived(start && end ? (Date.parse(end) - Date.parse(start)) / 86400000 : 0);
	const total = $derived(
		new Intl.NumberFormat('en-IE', {
			style: 'currency',
			currency: 'EUR',
			maximumFractionDigits: 0
		}).format(Math.max(0, nights) * (guests ?? 0) * 45)
	);
	const summary = $derived(
		nights > 0 ? `Reservation preview · ${start} at ${arrival} · ${total}` : ''
	);
	const selection = $derived([start, end, arrival, guests].join('/'));
</script>

<form
	aria-label="Observatory booking"
	onsubmit={(e) => {
		e.preventDefault();
		if (nights > 0) reviewed = selection;
	}}
	oninput={() => (reviewed = '')}
	onreset={() => (reviewed = '')}
>
	<header>
		<div>
			<strong>Mountain observatory</strong><small>Overnight pass · €45 per guest, per night</small>
		</div>
		<Badge variant="accent">Example</Badge>
	</header>
	<DateRangePicker
		label="Stay dates"
		startLabel="Check in"
		endLabel="Check out"
		startName="check-in"
		endName="check-out"
		bind:start
		bind:end
		required
		presets={false}
		invalid={!!start && start === end}
		hint={start && start === end ? 'Choose at least one night.' : ''}
	/>
	<div class="fields">
		<TimePicker
			name="arrival"
			label="Arrival"
			bind:value={arrival}
			format="24"
			min="15:00"
			max="22:00"
			required
		/>
		<NumberInput
			name="guests"
			label="Guests"
			min={1}
			max={8}
			precision={0}
			required
			bind:value={guests}
		/>
	</div>
	<footer>
		<strong>{nights > 0 ? total : 'Choose dates'}</strong>
		<Button type="reset" label="Reset dates" variant="ghost" />
		<Button type="submit" label="Review stay" disabled={nights <= 0} />
	</footer>
	{#if summary && reviewed === selection}<p role="status">{summary}</p>{/if}
</form>

<style>
	form {
		display: grid;
		width: 100%;
		min-width: 0;
		gap: 1rem;
		grid-template-columns: minmax(0, 1fr);
	}
	header,
	footer {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}
	header div,
	footer strong {
		flex: 1;
	}
	header strong {
		font-size: 1.125rem;
	}
	small {
		display: block;
		margin-top: 0.25rem;
		color: var(--hint-color);
	}
	.fields {
		display: grid;
		gap: 1rem;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
	}
	footer {
		padding-top: 1rem;
		border-top: 1px solid var(--sl-border);
	}
	p {
		margin: 0;
		color: var(--accent);
	}
</style>

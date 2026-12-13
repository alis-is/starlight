<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Form, FormField, Input, DateTimePicker, Button, Alert } from '@alis-is/starlight';

	let confirmation = $state('');
	let start = $state('2026-12-18T19:00');
</script>

<div class="reservation">
	<Form
		aria-label="Reserve a telescope"
		onreset={() => (confirmation = '')}
		oninput={() => (confirmation = '')}
		onsubmit={({ data }) => {
			confirmation = `${data.get('guest')} · ${String(data.get('start')).replace('T', ' ')}`;
		}}
	>
		{#snippet children(form)}
			<header>
				<strong>Reserve a telescope</strong>
				<small>North ridge · One hour · Local time</small>
			</header>
			<FormField name="guest">
				{#snippet children(field)}
					<Input {...field.input} label="Observer" autocomplete="name" required />
				{/snippet}
			</FormField>
			<DateTimePicker
				label="Session starts"
				name="start"
				bind:value={start}
				locale="en-GB"
				onchange={() => (confirmation = '')}
				required
				disabledDate={(date) => date === '2026-12-24'}
				hint="Closed for maintenance on 24 December 2026."
			/>
			<footer>
				<Button type="reset" label="Reset" variant="ghost" />
				<Button type="submit" label="Reserve" disabled={form.submitting} />
			</footer>
			{#if confirmation}
				<Alert title="Session reserved locally" variant="success">{confirmation}</Alert>
			{/if}
		{/snippet}
	</Form>
</div>

<style>
	.reservation {
		width: min(100%, 27rem);
	}
	.reservation :global(form) {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
	}
	strong {
		font-size: 1.25rem;
		letter-spacing: -0.025em;
	}
	small {
		display: block;
		margin-top: 0.375rem;
		color: var(--sl-muted);
	}
	footer {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		justify-content: flex-end;
		--button-width: auto;
	}
</style>

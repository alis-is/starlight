<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, Stepper } from '@alis-is/starlight';

	const steps = [
		{ label: 'Details', value: 'details', description: 'Name your workshop' },
		{ label: 'Schedule', value: 'schedule', description: 'Choose a date' },
		{ label: 'Review', value: 'review', description: 'Confirm your workshop' }
	];
	let title = $state('Digital photography');
	let date = $state('2026-04-15');
	let published = $state(false);
</script>

<div class="workshop">
	<Stepper {steps} label="Workshop setup" interactive>
		{#snippet panel({ step, next, back, canNext, canBack })}
			<div class="panel">
				{#if step.value === 'details'}
					<label>
						Workshop name
						<input type="text" class="sl-control" bind:value={title} />
					</label>
				{:else if step.value === 'schedule'}
					<label>
						Workshop date
						<input type="date" class="sl-control" bind:value={date} />
					</label>
				{:else}
					<p>{title} · {date}</p>
				{/if}
				<div class="actions">
					{#if canBack}<Button type="button" label="Back" variant="secondary" onclick={back} />{/if}
					{#if canNext}
						<Button
							type="button"
							label="Continue"
							onclick={next}
							disabled={step.value === 'details' ? !title.trim() : !date}
						/>
					{:else}
						<Button type="button" label="Publish workshop" onclick={() => (published = true)} />
					{/if}
				</div>
				{#if published}<p role="status">Workshop published</p>{/if}
			</div>
		{/snippet}
	</Stepper>
</div>

<style>
	.workshop {
		inline-size: min(100%, 33rem);
		--button-width: auto;
	}

	.panel {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: start;
		gap: var(--spacing);
		padding: max(0.75rem, var(--spacing));
		background: var(--card-background-color);
		border: 1px solid var(--input-border-color);
		border-radius: var(--border-radius);
	}

	label {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.375rem;
	}

	input {
		max-inline-size: 100%;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--spacing-f2);
	}

	p {
		margin: 0;
	}
</style>

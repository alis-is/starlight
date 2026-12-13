<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, NumberInput } from '@alis-is/starlight';

	const formId = $props.id();
	let amount = $state<number | null>(1234.5);
	let submitted = $state('');

	function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		submitted = String(new FormData(event.currentTarget).get('budget'));
	}
</script>

<div class="example">
	<NumberInput
		label="Daily budget"
		name="budget"
		form={formId}
		bind:value={amount}
		defaultValue={250}
		locale="de-DE"
		currency="EUR"
		precision={2}
		min={0}
		max={5000}
		step={0.25}
		required
		hint="Set a budget between €0 and €5,000."
	/>
	<form id={formId} aria-label="Daily budget" onsubmit={submit}>
		<Button type="submit" label="Save budget" --button-width="auto" />
		<Button type="reset" label="Reset budget" variant="secondary" --button-width="auto" />
	</form>
	<output aria-label="Budget result">
		{submitted ? `Saved ${submitted}` : 'Enter an amount to save your budget.'}
	</output>
</div>

<style>
	.example {
		display: grid;
		gap: 0.75rem;
	}

	form {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	output {
		color: var(--hint-color);
		font-size: 0.875rem;
	}
</style>

<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, RangeSlider } from '@alis-is/starlight';

	const formId = $props.id();
	let range = $state<[number, number]>([20, 70]);
	let submitted = $state('');

	function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		submitted = new FormData(event.currentTarget).getAll('distance').join(' to ');
	}
</script>

<div class="example">
	<RangeSlider
		label="Delivery distance"
		minLabel="Nearest distance"
		maxLabel="Farthest distance"
		name="distance"
		form={formId}
		bind:value={range}
		defaultValue={[25, 75]}
		min={0}
		max={100}
		step={5}
		hint="Distances are in kilometers."
	/>
	<form id={formId} aria-label="Delivery distance" onsubmit={submit}>
		<Button type="submit" label="Apply range" --button-width="auto" />
		<Button type="reset" label="Reset range" variant="secondary" --button-width="auto" />
	</form>
	{#if submitted}<output aria-label="Delivery result">Searching {submitted} km</output>{/if}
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

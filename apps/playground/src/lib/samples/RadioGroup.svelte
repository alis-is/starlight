<script>
	import '@alis-is/starlight/core.sass';
	import { RadioGroup } from '@alis-is/starlight';

	const options = [
		{ label: 'Daily', value: 'daily', schedule: 'Delivered every morning.' },
		{ label: 'Weekly', value: 'weekly', schedule: 'Delivered on Fridays.' },
		{ label: 'Monthly', value: 'monthly', schedule: 'Delivered on the first of each month.' }
	];
	let frequency = $state('weekly');
	const schedule = $derived(options.find((option) => option.value === frequency)?.schedule);
</script>

<p class="label">Email summary frequency</p>
<RadioGroup
	label="Email summary frequency"
	{options}
	bind:value={frequency}
	orientation="horizontal"
/>
<p class="schedule" aria-live="polite">{schedule}</p>

<style>
	.label {
		margin: 0 0 0.5rem;
		font-weight: 600;
	}

	.schedule {
		margin: 0.5rem 0 0;
		color: var(--hint-color);
	}
</style>

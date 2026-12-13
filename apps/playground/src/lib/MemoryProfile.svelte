<script lang="ts">
	import ColorPicker from '../../../../src/lib/components/ColorPicker.svelte';
	import DatePicker from '../../../../src/lib/components/DatePicker.svelte';
	import DateRangePicker from '../../../../src/lib/components/DateRangePicker.svelte';
	import DateTimePicker from '../../../../src/lib/components/DateTimePicker.svelte';
	import Form from '../../../../src/lib/components/Form.svelte';
	import FormField from '../../../../src/lib/components/FormField.svelte';
	import Input from '../../../../src/lib/components/Input.svelte';
	import TimePicker from '../../../../src/lib/components/TimePicker.svelte';
	import TimeRangePicker from '../../../../src/lib/components/TimeRangePicker.svelte';
	import type { AsyncFieldValidator } from '../../../../src/lib/internal/form-context';

	let { fieldCount = 0 }: { fieldCount?: number } = $props();
	const fields = $derived(Array.from({ length: fieldCount }, (_, index) => `item-${index}`));
	let submitted = $state(0);
	const validateField: AsyncFieldValidator = async (value) => {
		if (value === 'reserved') return 'This name is reserved.';
	};
</script>

{#if fieldCount}
	<Form
		validateOn="input"
		debounce={1000}
		onsubmit={({ data }) => {
			submitted = Array.from(data.keys()).length;
		}}
	>
		{#snippet children(form)}
			<output
				data-dirty={form.dirty}
				data-validating={form.validating}
				data-submitted={submitted}
				hidden
			></output>
			{#each fields as name, index (name)}
				<FormField {name} validateAsync={index === 0 ? validateField : undefined}>
					{#snippet children(field)}
						<Input
							{...field.input}
							label={`Item ${index + 1}`}
							defaultValue={`Item ${index + 1}`}
							required
						/>
					{/snippet}
				</FormField>
			{/each}
		{/snippet}
	</Form>
{:else}
	<DatePicker label="Date" defaultValue="2025-11-17" />
	<DateRangePicker label="Dates" start="2025-11-17" end="2025-11-21" />
	<DateTimePicker
		label="Date and time"
		defaultValue="2025-11-17T14:30"
		timeZone="America/New_York"
		timeZones={['America/New_York', 'Europe/Bratislava']}
		confirm
	/>
	<TimePicker label="Time" defaultValue="14:30" confirm />
	<TimeRangePicker label="Times" start="14:30" end="16:00" confirm />
	<ColorPicker label="Color" defaultValue="#254db5" />
{/if}

<style>
	:global(body) {
		margin: 1rem auto;
		max-width: min(calc(100% - 2rem), 48rem);
	}
</style>

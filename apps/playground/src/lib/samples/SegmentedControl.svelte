<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, SegmentedControl } from '@alis-is/starlight';

	const options = [
		{ label: 'Day', value: 'day' },
		{ label: 'Week', value: 'week', disabled: true },
		{ label: 'Month', value: 'month' }
	];
	let view = $state<string>();
	let submitted = $state('');

	function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		submitted = String(new FormData(event.currentTarget).get('view'));
	}
</script>

<form aria-label="Calendar preferences" onsubmit={submit}>
	<SegmentedControl
		{options}
		label="Calendar view"
		name="view"
		defaultValue="day"
		bind:value={view}
		required
	/>
	<div class="actions">
		<Button type="submit" label="Apply view" />
		<Button type="reset" label="Reset view" variant="secondary" />
	</div>
	{#if submitted}<span role="status">Calendar view saved: {submitted}</span>{/if}
</form>

<style>
	form {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: start;
		gap: 0.75rem;
		--button-width: auto;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--spacing-f2);
	}
</style>

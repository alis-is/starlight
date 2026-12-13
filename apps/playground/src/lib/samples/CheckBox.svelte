<script>
	import '@alis-is/starlight/core.sass';
	import { CheckBox } from '@alis-is/starlight';

	let summary = $state(true);
	let receipts = $state(false);
	const all = $derived(summary && receipts);
</script>

<fieldset>
	<legend>Report attachments</legend>
	<CheckBox
		label="Include all"
		checked={all}
		indeterminate={summary !== receipts}
		onchange={(event) => {
			summary = event.currentTarget.checked;
			receipts = event.currentTarget.checked;
		}}
	/>
	<div class="attachments">
		<CheckBox label="Expense summary" bind:checked={summary} />
		<CheckBox label="Receipts" bind:checked={receipts} />
	</div>
</fieldset>

<style>
	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
		min-inline-size: 0;
	}

	legend {
		padding: 0;
		margin-block-end: 0.5rem;
		font-weight: 600;
	}

	.attachments {
		margin-inline-start: 1.5rem;
	}
</style>

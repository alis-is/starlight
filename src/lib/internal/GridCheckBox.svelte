<script lang="ts">
	import './choice-colors.css';
	import './checkbox.css';

	let {
		label,
		showLabel = false,
		checked = false,
		indeterminate = false,
		disabled = false,
		onchange
	}: {
		label: string;
		showLabel?: boolean;
		checked?: boolean;
		indeterminate?: boolean;
		disabled?: boolean;
		onchange: () => void;
	} = $props();
</script>

<label class="sl-checkbox checkbox-container" class:disabled>
	<span class="checkmark-container">
		<input
			type="checkbox"
			aria-label={showLabel ? undefined : label}
			{checked}
			defaultChecked={checked}
			{indeterminate}
			{disabled}
			data-grid-control={showLabel ? undefined : ''}
			tabindex={showLabel ? undefined : -1}
			{onchange}
		/>
		<span class="checkmark"></span>
	</span>
	{#if showLabel}<span class="label">{label}</span>{/if}
</label>

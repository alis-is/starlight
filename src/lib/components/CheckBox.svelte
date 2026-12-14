<script lang="ts">
	import '../internal/choice-colors.css';
	import '../internal/checkbox.css';
	import { untrack } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { syncCheckedDefault, syncFormReset } from '../internal/form-reset.ts';

	interface Props extends Omit<HTMLInputAttributes, 'type'> {
		label?: string;
		checked?: boolean;
		/** Tri-state: shows a dash. Ignored once `checked` is true. */
		indeterminate?: boolean;
		crossedOutIfNotChecked?: boolean;
		class?: string;
	}

	let {
		label = '',
		defaultChecked = false,
		checked = $bindable(defaultChecked ?? false),
		indeterminate = false,
		crossedOutIfNotChecked = false,
		class: kclass = '',
		...rest
	}: Props = $props();

	const initialChecked = untrack(() => checked);
	let inputEl: HTMLInputElement | undefined = $state();
	$effect(() => {
		if (!inputEl) return;
		inputEl.indeterminate = !checked && indeterminate;
	});
</script>

<label class="sl-checkbox checkbox-container {kclass}" class:disabled={rest.disabled}>
	<span class="checkmark-container">
		<input
			bind:this={inputEl}
			type="checkbox"
			defaultChecked={initialChecked}
			bind:checked={() => checked, (next) => (checked = inputEl?.checked ?? next)}
			use:syncFormReset={(input) => (checked = input.checked)}
			use:syncCheckedDefault={defaultChecked ?? false}
			{...rest}
		/>
		<span class="checkmark"></span>
	</span>
	{#if label}
		<span class="label" class:crossed-out={crossedOutIfNotChecked && !checked}>{label}</span>
	{/if}
</label>

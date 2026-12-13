<script lang="ts">
	import { onMount, setContext, type Snippet } from 'svelte';
	import { RADIO_GROUP, type RadioGroupContext } from '../internal/radio-context.ts';
	import Radio from './Radio.svelte';

	interface Option {
		label: string;
		value: unknown;
		disabled?: boolean;
	}

	interface Props {
		value?: unknown;
		defaultValue?: unknown;
		name?: string;
		form?: string;
		label?: string;
		disabled?: boolean;
		required?: boolean;
		/** Convenience: render radios from a list. Nested <Radio> also works. */
		options?: Option[];
		orientation?: 'vertical' | 'horizontal';
		children?: Snippet;
		class?: string;
	}

	const uid = $props.id();
	let {
		defaultValue,
		value = $bindable(),
		name = uid,
		form,
		label,
		disabled = false,
		required = false,
		options,
		orientation = 'vertical',
		children,
		class: klass = ''
	}: Props = $props();

	let mounted = $state(false);
	onMount(() => {
		if (value === undefined && defaultValue !== undefined) value = defaultValue;
		mounted = true;
	});

	// Getters keep the shared name/value/disabled reactive across the context.
	const ctx: RadioGroupContext = {
		get name() {
			return name;
		},
		get form() {
			return form;
		},
		get defaultValue() {
			return defaultValue;
		},
		get value() {
			return value === undefined && !mounted ? defaultValue : value;
		},
		set value(v) {
			value = v;
		},
		get disabled() {
			return disabled;
		},
		get required() {
			return required;
		}
	};
	setContext(RADIO_GROUP, ctx);
</script>

<div
	class="sl-radio-group {orientation} {klass}"
	role="radiogroup"
	aria-label={label}
	aria-required={required || undefined}
>
	{#if options}
		{#each options as opt (opt.value)}
			<Radio value={opt.value} label={opt.label} disabled={opt.disabled} />
		{/each}
	{/if}
	{@render children?.()}
</div>

<style lang="sass">
.sl-radio-group
	display: flex
	gap: var(--radio-group-gap, var(--spacing-f2))

	&.vertical
		flex-direction: column

	&.horizontal
		flex-direction: row
		flex-wrap: wrap
		gap: var(--radio-group-gap, var(--spacing))
</style>

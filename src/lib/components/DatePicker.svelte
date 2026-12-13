<script lang="ts">
	import { untrack } from 'svelte';
	import Calendar from './Calendar.svelte';
	import DateField from '../internal/DateField.svelte';
	import { dateAllowed, observeToday, parseDate, todayValue } from '../internal/date-values.ts';
	import { getLocale } from '../internal/locale.ts';

	interface Props {
		id?: string;
		label?: string;
		/** Gregorian date in YYYY-MM-DD format, or an empty string. */
		value?: string;
		defaultValue?: string;
		name?: string;
		form?: string;
		min?: string;
		max?: string;
		disabledDate?: (value: string) => boolean;
		disabled?: boolean;
		readonly?: boolean;
		required?: boolean;
		invalid?: boolean;
		hint?: string;
		placeholder?: string;
		locale?: string;
		weekStartsOn?: number;
		/** Wait for Apply before committing calendar and action selections. */
		confirm?: boolean;
		class?: string;
		'aria-describedby'?: string;
		onchange?: (value: string) => void;
	}

	const i18n = getLocale();
	let {
		label = i18n.text('Date'),
		defaultValue,
		value = $bindable(defaultValue ?? ''),
		name,
		min,
		max,
		disabledDate,
		locale = i18n.locale,
		weekStartsOn,
		confirm = false,
		onchange,
		...rest
	}: Props = $props();

	const initialValue = untrack(() => value);
	let open = $state(false);
	let pending = $state<string>();
	let today = $state(todayValue());
	const selection = $derived(confirm ? (pending ?? value) : value);
	let field: ReturnType<typeof DateField>;

	$effect(() => {
		if (open) return observeToday((date) => (today = date));
	});
	$effect.pre(() => {
		if (!open || !confirm) pending = undefined;
	});

	function commit(date: string) {
		field.setDates(date);
		open = false;
	}

	function choose(date: string) {
		if (confirm) pending = date;
		else commit(date);
	}

	function available(date: string) {
		return Boolean(parseDate(date) && dateAllowed(date, min, max, disabledDate));
	}

	function chooseToday() {
		const date = todayValue();
		if (available(date)) choose(date);
	}
</script>

<DateField
	{label}
	{locale}
	{min}
	{max}
	{disabledDate}
	startName={name}
	defaultStart={defaultValue ?? initialValue}
	bind:this={field}
	bind:start={value}
	bind:open
	onchange={(date) => onchange?.(date)}
	{...rest}
>
	<Calendar
		embedded
		value={selection}
		{min}
		{max}
		{disabledDate}
		{locale}
		{weekStartsOn}
		onselect={choose}
	/>
	<div class="sl-picker-actions date-actions">
		<button class="date-action" type="button" onclick={() => choose('')}>
			{i18n.text('Clear')}
		</button>
		<button class="date-action" type="button" disabled={!available(today)} onclick={chooseToday}>
			{i18n.text('Today')}
		</button>
		{#if confirm}
			<button class="date-action" type="button" onclick={() => (open = false)}>
				{i18n.text('Cancel')}
			</button>
			<button
				class="date-action primary"
				type="button"
				disabled={Boolean(selection && !available(selection))}
				onclick={() => commit(selection)}
			>
				{i18n.text('Apply')}
			</button>
		{/if}
	</div>
</DateField>

<script lang="ts">
	import { untrack } from 'svelte';
	import TimeField from '../internal/TimeField.svelte';
	import TimeOptions from '../internal/TimeOptions.svelte';
	import TimePanel from '../internal/TimePanel.svelte';
	import { getLocale } from '../internal/locale.ts';
	import {
		containsTime,
		isTimePart,
		localTime,
		nearestTime,
		normalizeMinuteStep,
		onMinuteStep,
		parseTime,
		stepTime,
		timeFormatter,
		timeIntervals,
		timeValue,
		type TimeFormat
	} from '../internal/time-values.ts';

	interface Props {
		/** Local time in HH:mm or HH:mm:ss form. */
		value?: string;
		defaultValue?: string;
		min?: string;
		max?: string;
		format?: TimeFormat;
		seconds?: boolean;
		/** Available minutes start at 0 each hour and advance by this many minutes. */
		minuteStep?: number;
		/** Keep popup selections pending until Apply is pressed. */
		confirm?: boolean;
		locale?: string;
		id?: string;
		name?: string;
		form?: string;
		label?: string;
		hint?: string;
		disabled?: boolean;
		required?: boolean;
		invalid?: boolean;
		class?: string;
		'aria-describedby'?: string;
		onchange?: (value: string) => void;
	}

	const i18n = getLocale();
	let {
		defaultValue,
		value = $bindable(defaultValue ?? ''),
		min = '',
		max = '',
		format,
		seconds,
		minuteStep = 1,
		confirm = false,
		locale,
		id,
		name,
		form,
		label,
		hint,
		disabled,
		required,
		invalid,
		class: klass,
		'aria-describedby': description,
		onchange
	}: Props = $props();

	const initial = untrack(() => value);
	const resetValue = $derived(defaultValue ?? initial);
	const withSeconds = $derived(
		seconds ?? [value, resetValue, min, max].some((time) => time.length === 8)
	);
	const formatter = $derived(timeFormatter(locale ?? i18n.locale, format, withSeconds));
	const intervals = $derived(timeIntervals(min, max));
	const step = $derived(normalizeMinuteStep(minuteStep));
	const invalidMessage = $derived(i18n.text('Enter a valid time'));
	const fieldLabel = $derived(label ?? i18n.text('Time'));
	let open = $state(false);
	let draft = $state<string>();
	let revision = $state(0);
	const selected = $derived((confirm ? draft : undefined) ?? value);
	const draftMessage = $derived(validate(selected));

	function validate(next: string) {
		if (invalid) return invalidMessage;
		if (!next) return '';
		const parsed = parseTime(next);
		if (parsed === undefined) return invalidMessage;
		if (!containsTime(intervals, parsed))
			return i18n.text('Choose a time within the allowed range');
		return onMinuteStep(parsed, step)
			? ''
			: i18n.text('Choose a time that matches the minute interval');
	}

	function change(next: string, notify = true) {
		if (next === value) return;
		value = next;
		if (notify) onchange?.(next);
	}

	function choose(next: string) {
		if (confirm) draft = next;
		else {
			revision += 1;
			change(next);
		}
	}

	function now() {
		const next = nearestTime(intervals, localTime(), withSeconds, step);
		if (next !== undefined) choose(timeValue(next, withSeconds));
	}

	function apply() {
		if (draftMessage) return;
		revision += 1;
		change(selected);
		open = false;
	}
</script>

<TimeField
	bind:open
	{id}
	{form}
	label={fieldLabel}
	popupLabel={i18n.text('Choose time')}
	{hint}
	{disabled}
	{required}
	{invalid}
	class={klass}
	{description}
	onclose={() => (draft = undefined)}
	fields={[
		{
			...formatter,
			value,
			defaultValue: resetValue,
			name,
			label: fieldLabel || i18n.text('Time'),
			invalidMessage,
			revision,
			step: (value, part, direction) =>
				isTimePart(part)
					? stepTime(value, part, direction, intervals, withSeconds, step)
					: undefined,
			validate,
			change
		}
	]}
>
	<TimePanel
		close={() => (open = false)}
		clear={() => choose('')}
		{now}
		nowDisabled={nearestTime(intervals, 0, withSeconds, step) === undefined}
		apply={confirm ? apply : undefined}
		applyDisabled={!!draftMessage}
		message={confirm ? draftMessage : undefined}
	>
		<TimeOptions
			value={selected}
			{intervals}
			{formatter}
			seconds={withSeconds}
			minuteStep={step}
			{choose}
			autofocus
		/>
	</TimePanel>
</TimeField>

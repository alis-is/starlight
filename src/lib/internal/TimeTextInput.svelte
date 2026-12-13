<script lang="ts" module>
	import type { Segment } from './segmented-input.ts';
	import type { TimePart } from './time-values.ts';

	export type TimeFieldPart = TimePart | 'day' | 'month' | 'year';

	export interface TimeFieldEntry {
		value: string;
		defaultValue: string;
		name?: string;
		label?: string;
		placeholder: string;
		invalidMessage: string;
		revision: number;
		display: (value: string) => string;
		parse: (text: string) => string | undefined;
		segments: (value: string) => Segment<TimeFieldPart>[];
		step: (value: string, part: TimeFieldPart, direction: 1 | -1) => string | undefined;
		validate: (value: string) => string;
		change: (value: string, notify: boolean) => void;
	}
</script>

<script lang="ts">
	import { syncFormReset } from './form-reset.ts';
	import { handleSegmentKey } from './segmented-input.ts';

	interface Props {
		id: string;
		entry: TimeFieldEntry;
		form?: string;
		disabled: boolean;
		required: boolean;
		description?: string;
		message?: string;
		open: () => void;
		close?: () => void;
		onreset?: () => void;
	}

	let {
		id,
		entry,
		form,
		disabled,
		required,
		description,
		message = $bindable(),
		open,
		close,
		onreset
	}: Props = $props();
	let input = $state<HTMLInputElement>();
	let attempted = $state(false);
	let edit = $state<{ text: string; value: string; malformed: boolean; revision: number }>();
	const draft = $derived(
		edit?.value === entry.value && edit.revision === entry.revision ? edit : undefined
	);
	const text = $derived(draft?.text ?? entry.display(entry.value));
	const error = $derived(draft?.malformed ? entry.invalidMessage : entry.validate(entry.value));

	$effect(() => {
		input?.setCustomValidity(error);
		message =
			attempted && !disabled ? error || (required && !text ? entry.invalidMessage : '') : '';
	});

	function reset(node: HTMLInputElement) {
		return syncFormReset(node, () => {
			attempted = false;
			edit = undefined;
			entry.change(entry.defaultValue, false);
			node.value = entry.display(entry.defaultValue);
			node.setCustomValidity(entry.validate(entry.defaultValue));
			onreset?.();
		});
	}

	function oninput(event: Event & { currentTarget: HTMLInputElement }) {
		const node = event.currentTarget;
		const parsed = entry.parse(node.value);
		const value = parsed ?? '';
		edit = { text: node.value, value, malformed: parsed === undefined, revision: entry.revision };
		node.setCustomValidity(parsed === undefined ? entry.invalidMessage : entry.validate(value));
		entry.change(value, true);
	}

	function onblur() {
		if (draft && !draft.malformed) edit = undefined;
	}

	function onkeydown(event: KeyboardEvent & { currentTarget: HTMLInputElement }) {
		if (event.isComposing) return;
		if (event.key === 'Escape' && close) {
			event.preventDefault();
			event.stopPropagation();
			close();
			return;
		}
		if (event.altKey && event.key === 'ArrowDown') {
			event.preventDefault();
			open();
			return;
		}
		if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
		handleSegmentKey(
			event,
			entry.segments(text),
			(part, direction) => {
				const next = entry.step(entry.value, part, direction);
				if (next === undefined) return;
				edit = undefined;
				entry.change(next, true);
				return entry.display(next);
			},
			entry.segments
		);
	}
</script>

<input
	bind:this={input}
	use:reset
	{id}
	type="text"
	dir="ltr"
	class="time-text"
	{form}
	{disabled}
	{required}
	value={text}
	placeholder={entry.placeholder}
	autocomplete="off"
	spellcheck={false}
	aria-label={entry.label}
	aria-describedby={description}
	aria-invalid={!!error || !!message}
	oninvalid={() => (attempted = true)}
	{oninput}
	{onblur}
	{onkeydown}
/>
{#if entry.name}
	<input type="hidden" name={entry.name} {form} {disabled} value={entry.value} />
{/if}

<style lang="sass">
.time-text
	flex: 1 1 0
	font-variant-numeric: tabular-nums

	&:focus-visible
		box-shadow: 0 1px var(--input-focus-color, var(--accent))
</style>

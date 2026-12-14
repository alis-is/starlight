<script lang="ts">
	import '../internal/input.css';
	import '../internal/autofill.css';
	import { untrack } from 'svelte';
	import type { HTMLTextareaAttributes } from 'svelte/elements';
	import TextFieldMessage from '../internal/TextFieldMessage.svelte';
	import { observeNativeValue, syncValueDefault } from '../internal/form-reset.ts';

	interface Props extends Omit<HTMLTextareaAttributes, 'value'> {
		value?: string;
		defaultValue?: string;
		label?: string;
		hint?: string;
		invalid?: boolean;
		/** Grow to fit content instead of scrolling. */
		autosize?: boolean;
		/** Show the current character count. */
		characterCount?: boolean;
		class?: string;
	}

	const uid = $props.id();
	let {
		defaultValue = '',
		value = $bindable(defaultValue),
		label = '',
		hint = '',
		invalid = false,
		autosize,
		characterCount,
		rows = 3,
		id = uid,
		disabled,
		'aria-describedby': describedBy,
		'aria-invalid': ariaInvalid,
		class: klass,
		...rest
	}: Props = $props();
	const initialValue = untrack(() => value ?? '');
	const hintId = `${uid}-hint`;
	const countId = `${uid}-count`;
	const count = $derived(characterCount ? (value?.replace(/\r\n?/g, '\n').length ?? 0) : undefined);
	const isInvalid = $derived(invalid || ariaInvalid === true || ariaInvalid === 'true');
	let textarea: HTMLTextAreaElement;

	function autosizeAction(node: HTMLTextAreaElement) {
		if (CSS.supports('field-sizing: content')) return;
		// Older engines need to remeasure wrapped text when the field changes width.
		const resize = () => {
			node.style.height = 'auto';
			node.style.height = `${node.scrollHeight}px`;
		};
		$effect(() => {
			if (!autosize) return;
			const height = node.style.height;
			let width = node.clientWidth;
			const observer = new ResizeObserver(() => {
				if (width === node.clientWidth) return;
				width = node.clientWidth;
				resize();
			});
			observer.observe(node);
			$effect(() => {
				void value;
				void rows;
				resize();
			});
			return () => {
				observer.disconnect();
				node.style.height = height;
			};
		});
	}
</script>

<div class="sl-field sl-textarea {klass}" class:invalid={isInvalid} class:disabled>
	<div class="sl-control sl-input">
		<label class="sl-field-content" for={id}>
			{#if label}<span class="sl-field-label">{label}</span>{/if}
			<textarea
				bind:this={textarea}
				{id}
				{rows}
				{disabled}
				defaultValue={initialValue}
				use:observeNativeValue={{ read: (input) => (value = input.value) }}
				bind:value={() => value, (next) => (value = textarea?.value ?? next)}
				use:syncValueDefault={defaultValue}
				style:--_rows={autosize ? rows : undefined}
				class:autosize
				use:autosizeAction
				aria-invalid={isInvalid || (ariaInvalid ?? false)}
				aria-describedby={[describedBy, hint && hintId, count !== undefined && countId]
					.filter(Boolean)
					.join(' ') || undefined}
				{...rest}></textarea>
		</label>
	</div>
	<TextFieldMessage
		id={hintId}
		message={hint}
		{invalid}
		{countId}
		{count}
		maxlength={rest.maxlength}
	/>
</div>

<style lang="sass">
textarea
	resize: vertical

	&.autosize
		resize: none
		overflow-y: auto

		@supports (field-sizing: content)
			field-sizing: content
			min-block-size: calc(var(--_rows) * 1lh)
</style>

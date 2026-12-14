<script lang="ts">
	import '../internal/input.css';
	import { tick, untrack } from 'svelte';
	import { isCompositionKey } from '../internal/composition.ts';
	import { syncFormReset } from '../internal/form-reset.ts';
	import { getLocale } from '../internal/locale.ts';
	import { RowKeys } from '../internal/row-keys.ts';
	import TimesIcon from '../la/icons/times-solid.svelte';

	interface Props {
		id?: string;
		label?: string;
		placeholder?: string;
		values?: string[];
		/** Values restored by a native form reset. Defaults to the initial selection. */
		defaultValues?: string[];
		/** Native form field name. Each tag submits a separate value. */
		name?: string;
		form?: string;
		required?: boolean;
		disabled?: boolean;
		/** Text used to separate multiple tags. An empty string disables splitting. */
		separator?: string;
		class?: string;
		'aria-describedby'?: string;
		onchange?: (values: string[]) => void;
	}

	const uid = $props.id();
	const i18n = getLocale();
	let {
		id = uid,
		label,
		placeholder,
		defaultValues,
		values = $bindable(defaultValues ? [...defaultValues] : []),
		name,
		form,
		required = false,
		disabled = false,
		separator = ',',
		class: klass = '',
		'aria-describedby': describedBy,
		onchange
	}: Props = $props();

	const initialValues = untrack(() => [...values]);
	const keys = new RowKeys();
	const chips = $derived(keys.rows(values));
	const fieldLabel = $derived(label ?? i18n.text('Tags'));
	let list: HTMLUListElement;
	let input = $state<HTMLInputElement>();
	let editor = $state<HTMLInputElement>();
	let draft = $state('');
	let editing = $state<number>();
	let editText = $state('');
	let composingInput: HTMLInputElement | undefined;

	$effect(() => {
		input?.setCustomValidity(
			required && !values.length && draft.length && !draft.trim()
				? i18n.text('Add at least one tag.')
				: ''
		);
	});

	function change(next: string[]) {
		values = next;
		onchange?.(next);
	}

	function add(parts: string[]) {
		const tags = parts.map((part) => part.trim()).filter(Boolean);
		if (!disabled && tags.length) change([...values, ...tags]);
	}

	function commitDraft() {
		if (!draft) return;
		add([draft]);
		draft = '';
		if (input) input.value = '';
	}

	function startComposition(event: CompositionEvent & { currentTarget: HTMLInputElement }) {
		composingInput = event.currentTarget;
	}

	function isComposing(event: KeyboardEvent) {
		return (composingInput && event.target === composingInput) || isCompositionKey(event);
	}

	function onDraftInput(event: Event & { currentTarget: HTMLInputElement }) {
		const field = event.currentTarget;
		draft = field.value;
		if (
			!separator ||
			!draft.includes(separator) ||
			composingInput === field ||
			(event instanceof InputEvent && event.isComposing)
		)
			return;
		const parts = draft.split(separator);
		draft = field.value = parts.pop()!;
		add(parts);
	}

	function endDraftComposition(event: CompositionEvent & { currentTarget: HTMLInputElement }) {
		composingInput = undefined;
		onDraftInput(event);
		if (!event.currentTarget.matches(':focus')) commitDraft();
	}

	function focusChip(index: number) {
		const button = list.querySelector<HTMLButtonElement>(`[data-tag-index="${index}"]`);
		(button ?? input)?.focus();
	}

	function horizontalStep(key: string) {
		if (key !== 'ArrowLeft' && key !== 'ArrowRight') return 0;
		const rtl = getComputedStyle(list).direction === 'rtl';
		return (key === 'ArrowLeft') !== rtl ? -1 : 1;
	}

	function onDraftKeydown(event: KeyboardEvent) {
		if (isComposing(event)) return;
		if (event.key === 'Enter' && draft.trim()) {
			event.preventDefault();
			commitDraft();
		} else if (
			values.length &&
			!draft &&
			(event.key === 'Backspace' || horizontalStep(event.key) < 0)
		) {
			event.preventDefault();
			focusChip(values.length - 1);
		}
	}

	async function remove(key: number, button: HTMLButtonElement) {
		const chip = chips.find(({ uid }) => uid === key);
		if (disabled || !chip) return;
		const active = (button.getRootNode() as Document | ShadowRoot).activeElement;
		const focused = active === button || (editing === key && active === editor);
		if (editing === key) {
			editing = undefined;
			if (composingInput === editor) composingInput = undefined;
		}
		keys.remove(chip.it, chip.uid);
		change(values.filter((_, index) => index !== chip.i));
		if (focused) {
			await tick();
			focusChip(Math.min(chip.i, values.length - 1));
		}
	}

	function onChipKeydown(
		event: KeyboardEvent & { currentTarget: HTMLButtonElement },
		key: number,
		index: number
	) {
		if (isCompositionKey(event)) return;
		if (event.key === 'Backspace' || event.key === 'Delete') {
			event.preventDefault();
			void remove(key, event.currentTarget);
		} else {
			const step = horizontalStep(event.key);
			if (step) {
				event.preventDefault();
				if (index + step >= 0) focusChip(index + step);
			}
		}
	}

	async function startEdit(key: number, tag: string) {
		editText = tag;
		editing = key;
		await tick();
		if (editing !== key) return;
		editor?.focus();
		editor?.select();
	}

	function endEdit(key: number, value: string) {
		if (editing !== key) return;
		if (composingInput === editor) composingInput = undefined;
		editing = undefined;
		const chip = chips.find(({ uid }) => uid === key);
		const tag = value.trim();
		if (disabled || !chip || !tag || tag === chip.it) return;
		keys.remove(chip.it, chip.uid);
		change(values.map((item, index) => (index === chip.i ? tag : item)));
	}

	async function onEditKeydown(
		event: KeyboardEvent & { currentTarget: HTMLInputElement },
		key: number,
		index: number
	) {
		if (isComposing(event) || (event.key !== 'Enter' && event.key !== 'Escape')) return;
		event.preventDefault();
		endEdit(key, event.key === 'Escape' ? '' : event.currentTarget.value);
		await tick();
		focusChip(index);
	}

	function reset() {
		composingInput = undefined;
		editing = undefined;
		draft = '';
		if (input) input.value = '';
		values = [...(defaultValues ?? initialValues)];
	}
</script>

<div class="sl-field {klass}" class:disabled>
	{#if name}
		{#each chips as { uid, it: tag } (uid)}
			<input
				type="hidden"
				{name}
				{form}
				{disabled}
				value={editing === uid ? editText.trim() || tag : tag}
			/>
		{/each}
		{#if draft.trim()}
			<input type="hidden" {name} {form} {disabled} value={draft.trim()} />
		{/if}
	{/if}
	<div class="sl-control sl-input tag-control">
		<div class="sl-field-content">
			{#if fieldLabel}<label class="sl-field-label" for={id}>{fieldLabel}</label>{/if}
			<ul class="tags" role="list" aria-label={i18n.text('Added tags')} bind:this={list}>
				{#each chips as { uid, it: tag, i } (uid)}
					<li class="tag">
						{#if editing === uid}
							<input
								type="text"
								class="editor"
								aria-label={i18n.text('Edit {label}', { label: tag })}
								{disabled}
								size={Math.max(3, Math.min(20, tag.length))}
								bind:this={editor}
								bind:value={editText}
								oncompositionstart={startComposition}
								oncompositionend={(event) => {
									composingInput = undefined;
									if (!event.currentTarget.matches(':focus'))
										endEdit(uid, event.currentTarget.value);
								}}
								onblur={(event) => {
									if (composingInput !== event.currentTarget)
										endEdit(uid, event.currentTarget.value);
								}}
								onkeydown={(event) => void onEditKeydown(event, uid, i)}
							/>
						{:else}
							<button
								type="button"
								class="tag-value unstyle-button"
								data-tag-index={i}
								aria-label={i18n.text('Edit {label}', { label: tag })}
								{disabled}
								onclick={() => void startEdit(uid, tag)}
								onkeydown={(event) => onChipKeydown(event, uid, i)}
							>
								<bdi>{tag}</bdi>
							</button>
						{/if}
						<button
							type="button"
							class="tag-remove unstyle-button"
							aria-label={i18n.text('Remove {label}', { label: tag })}
							{disabled}
							onmousedown={(event) => {
								if (editing === uid && event.button === 0) event.preventDefault();
							}}
							onclick={(event) => void remove(uid, event.currentTarget)}
							onkeydown={(event) => onChipKeydown(event, uid, i)}
						>
							<span aria-hidden="true"><TimesIcon /></span>
						</button>
					</li>
				{/each}
				<li class="draft">
					<input
						{id}
						{form}
						{disabled}
						type="text"
						aria-label={fieldLabel || i18n.text('Tags')}
						aria-describedby={describedBy}
						required={required && !values.length}
						placeholder={placeholder ?? i18n.text('Add a tag…')}
						autocomplete="off"
						value={draft}
						bind:this={input}
						use:syncFormReset={reset}
						oninput={onDraftInput}
						oncompositionstart={startComposition}
						oncompositionend={endDraftComposition}
						onkeydown={onDraftKeydown}
						onblur={(event) => {
							if (composingInput !== event.currentTarget) commitDraft();
						}}
					/>
				</li>
			</ul>
		</div>
	</div>
</div>

<style lang="sass">
.tag-control
	min-block-size: var(--sl-control-height)

.tags
	display: flex
	align-items: center
	flex-wrap: wrap
	gap: var(--spacing-f2)
	margin: 0
	padding: 0
	list-style: none

.draft
	flex: 1 1 8ch
	min-inline-size: 0

	input
		inline-size: 100%

.tag
	display: inline-flex
	align-items: center
	gap: .125em
	min-inline-size: 0
	max-inline-size: 100%
	padding-inline: .125em
	border-radius: 999px
	background: var(--accent-soft)
	font-size: .875em

	@media (forced-colors: active)
		outline: 1px solid ButtonText

	.editor
		margin-inline-start: .5em
		min-inline-size: 0
		max-inline-size: calc(100% - var(--_remove-size) - .75em)
		border-block-end: 1px solid var(--accent)

button
	min-inline-size: 0
	min-block-size: var(--_remove-size)
	border-radius: 999px
	color: inherit
	touch-action: manipulation

	&:hover:enabled
		background: color-mix(in srgb, currentColor 12%, transparent)

	&:enabled:active
		background-color: var(--sl-pressed)

	&:focus-visible
		outline: var(--sl-focus-ring, 2px solid var(--accent))
		outline-offset: -2px

.tag-value
	padding-inline: .5em
	overflow-wrap: anywhere

.tag-remove
	display: grid
	place-items: center
	flex: none
	inline-size: var(--_remove-size)

	span
		display: grid

	:global(svg)
		inline-size: 1.125em
		fill: currentColor

.tags
	--_remove-size: max(24px, 1.7em)

	@media (pointer: coarse)
		--_remove-size: var(--sl-touch-target, 2.75rem)

		input
			font-size: max(1rem, var(--input-font-size, var(--font-size, 1rem)))

		.draft input
			min-block-size: var(--sl-touch-target, 2.75rem)
</style>

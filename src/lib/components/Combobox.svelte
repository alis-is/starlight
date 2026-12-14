<script lang="ts">
	import '../internal/input.css';
	import { untrack, type Snippet } from 'svelte';
	import AngleDownIcon from '../icons/angle-down.svelte';
	import { syncFormReset, syncValueDefault } from '../internal/form-reset.ts';
	import { getLocale } from '../internal/locale.ts';
	import { recentGroup, sameMenuItem } from '../internal/menu-items.ts';
	import type { SelectItem } from '../types.ts';
	import MenuPanel from '../internal/MenuPanel.svelte';

	interface Props {
		id?: string;
		label?: string;
		placeholder?: string;
		value?: string;
		defaultValue?: string;
		options?: SelectItem[];
		/** Loads suggestions for the current text. Receives an abort signal for each request. */
		loadOptions?: (query: string, signal: AbortSignal) => Promise<SelectItem[]>;
		/** Delay in milliseconds before requesting a non-empty search. */
		debounce?: number;
		/** Maximum number of successful searches retained per combobox. Defaults to zero. */
		cacheSize?: number;
		/** Lifetime in milliseconds from a successful load. Omit for no expiry. Zero disables reuse. */
		cacheTTL?: number;
		/** Changing this key discards cached results and reloads open suggestions. */
		cacheKey?: string | number;
		/** Number of recent selections shown while the search is empty. Defaults to zero. */
		recentLimit?: number;
		/** Renders the contents of a suggestion. The combobox provides its interactive wrapper. */
		suggestion?: Snippet<[SelectItem]>;
		loading?: boolean;
		virtual?: boolean;
		name?: string;
		form?: string;
		disabled?: boolean;
		required?: boolean;
		class?: string;
		'aria-describedby'?: string;
		/** Choosing a suggestion sets the text value to the item's label. */
		onselect?: (item: SelectItem) => void;
		/** @deprecated Use onselect. */
		onselected?: (item: SelectItem) => void;
	}

	const uid = $props.id();
	const i18n = getLocale();
	let {
		id = uid,
		label,
		placeholder,
		defaultValue,
		value = $bindable(defaultValue ?? ''),
		options = [],
		loadOptions,
		debounce,
		cacheSize,
		cacheTTL,
		cacheKey,
		recentLimit = 0,
		suggestion,
		loading,
		virtual,
		name,
		form,
		disabled = false,
		required = false,
		class: klass = '',
		'aria-describedby': describedBy,
		onselect: selectCallback,
		onselected
	}: Props = $props();

	const initialValue = untrack(() => value);
	const fieldLabel = $derived(label ?? i18n.text('Suggestions'));
	const historySize = $derived(
		Number.isFinite(recentLimit) ? Math.max(0, Math.floor(recentLimit)) : 0
	);
	let history = $state.raw<SelectItem[]>([]);
	let inputElement: HTMLInputElement;

	// Trim retained selections when the caller reduces the limit.
	$effect(() => {
		const limit = historySize;
		untrack(() => {
			if (history.length > limit) history = history.slice(0, limit);
		});
	});

	function onselect(item: SelectItem) {
		if (historySize)
			history = [
				item,
				...history.filter((recent) => recent.label !== item.label || !sameMenuItem(item, recent))
			].slice(0, historySize);
		value = item.label;
		(selectCallback ?? onselected)?.(item);
	}
</script>

<div class="sl-field {klass}" class:disabled>
	<MenuPanel
		items={options}
		{loadOptions}
		{debounce}
		{cacheSize}
		{cacheTTL}
		{cacheKey}
		{loading}
		virtual={virtual ?? 'auto'}
		recent={recentGroup(history)}
		itemContent={suggestion}
		{disabled}
		{onselect}
		editable
		minWidth={0}
	>
		{#snippet menuButton({
			open,
			close,
			toggle,
			isOpen,
			popupId,
			activeOptionId,
			searchInputEvents,
			onInputKeydown
		})}
			<div class="sl-control sl-input combobox-control" class:expanded={isOpen}>
				<div class="sl-field-content">
					{#if fieldLabel}<label class="sl-field-label" for={id}>{fieldLabel}</label>{/if}
					<div class="value-row">
						<input
							bind:this={inputElement}
							{id}
							{name}
							{form}
							{disabled}
							{required}
							type="text"
							role="combobox"
							placeholder={placeholder ?? i18n.text('Type to search…')}
							aria-label={fieldLabel || i18n.text('Suggestions')}
							aria-describedby={describedBy}
							aria-expanded={isOpen}
							aria-autocomplete="list"
							aria-controls={isOpen ? popupId : undefined}
							aria-activedescendant={activeOptionId}
							autocomplete="off"
							defaultValue={initialValue}
							bind:value
							use:syncValueDefault={defaultValue ?? initialValue}
							use:syncFormReset={(input) => {
								value = input.value;
								close();
							}}
							onclick={open}
							{...searchInputEvents}
							onkeydown={onInputKeydown}
						/>
						<button
							type="button"
							class="arrow unstyle-button"
							class:flip={isOpen}
							{disabled}
							tabindex="-1"
							aria-label={i18n.text(isOpen ? 'Hide suggestions' : 'Show suggestions')}
							aria-haspopup="listbox"
							aria-expanded={isOpen}
							aria-controls={isOpen ? popupId : undefined}
							onclick={() => {
								inputElement.focus({ preventScroll: true });
								toggle();
							}}
						>
							<span aria-hidden="true"><AngleDownIcon /></span>
						</button>
					</div>
				</div>
			</div>
		{/snippet}
	</MenuPanel>
</div>

<style lang="sass">
.combobox-control
	min-block-size: var(--sl-control-height)

	&.expanded
		border-color: var(--input-focus-color, var(--accent))

	@media (pointer: coarse)
		min-block-size: var(--sl-touch-target, 2.75rem)

		input
			font-size: max(1rem, var(--input-font-size, var(--font-size, 1rem)))

.value-row
	display: flex
	align-items: center
	gap: var(--spacing-f2)
	min-inline-size: 0

	input
		flex: 1
		min-inline-size: 0

.arrow
	display: grid
	place-items: center
	flex: none
	inline-size: max(24px, 1lh)
	aspect-ratio: 1
	border-radius: calc(var(--input-border-radius) / 2)
	color: var(--hint-color)
	touch-action: manipulation

	@media (pointer: coarse)
		inline-size: var(--sl-touch-target, 2.75rem)

	span
		display: flex
		width: var(--select-item-icon-size, 1.125rem)
		height: var(--select-item-icon-size, 1.125rem)
		fill: currentColor

		@media (prefers-reduced-motion: no-preference)
			transition: transform var(--sl-duration) var(--sl-spring, var(--sl-ease))

	&.flip, &:hover:enabled
		color: var(--accent)

	&:enabled:active
		background-color: var(--sl-pressed)

	&.flip span
		transform: rotate(180deg)
</style>

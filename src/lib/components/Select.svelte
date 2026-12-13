<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import AngleDownIcon from '../icons/angle-down.svelte';
	import { isCompositionKey } from '../internal/composition.ts';
	import { getLocale } from '../internal/locale.ts';
	import { indexMenuItems, sameMenuSelection } from '../internal/menu-items.ts';
	import { syncFormReset } from '../internal/form-reset.ts';
	import { RowKeys } from '../internal/row-keys.ts';
	import { withExits } from '../internal/with-exits.svelte.ts';
	import TimesIcon from '../la/icons/times-solid.svelte';
	import type { SelectItem } from '../types.ts';
	import MenuPanel from '../internal/MenuPanel.svelte';

	type Chip = { it: SelectItem; i: number; uid: number };

	interface Props {
		label?: string;
		placeholder?: string;
		options?: SelectItem[];
		value?: SelectItem | undefined;
		multiple?: boolean;
		/** Selected options in multiple mode. */
		values?: SelectItem[];
		selectedItemIndex?: number;
		/** Native form field name. Multiple selections submit one entry per item. */
		name?: string;
		/** ID of the associated form. Defaults to the nearest ancestor form. */
		form?: string;
		class?: string;
		disabled?: boolean;
		/** Adds a filter to the options popup. */
		searchable?: boolean;
		/** Loads the options for the current search. A new search or closing the popup aborts the request. */
		loadOptions?: (query: string, signal: AbortSignal) => Promise<SelectItem[]>;
		/** Delay in milliseconds before requesting a non-empty search. */
		debounce?: number;
		/** Maximum number of successful searches retained per select. Defaults to zero. */
		cacheSize?: number;
		/** Lifetime in milliseconds from a successful load. Omit for no expiry. Zero disables reuse. */
		cacheTTL?: number;
		/** Changing this key discards cached results and reloads an open menu. */
		cacheKey?: string | number;
		/** Shows a loading state while options are provided externally. */
		loading?: boolean;
		/** Controls windowing of options. Defaults to windowing lists of at least 100 items. */
		virtual?: boolean;
		/** Allows a new option to be created from the search text. */
		creatable?: boolean;
		/** Supplies the new option. Return undefined to leave the search text unchanged. */
		oncreate?: (label: string) => SelectItem | undefined;
		menuButtonContent?: import('svelte').Snippet;
		onselect?: (item: SelectItem) => void;
		/** @deprecated Use onselect. */
		onselected?: (item: SelectItem) => void;
		/** Fires when the selection changes in multiple mode. */
		onchange?: (items: SelectItem[]) => void;
	}

	let {
		label,
		placeholder,
		options = [],
		value = $bindable(undefined),
		multiple,
		values = $bindable([]),
		selectedItemIndex = -1,
		name,
		form,
		class: klass,
		disabled,
		searchable,
		loadOptions,
		debounce,
		cacheSize,
		cacheTTL,
		cacheKey,
		loading,
		virtual,
		creatable = false,
		oncreate,
		onselect: selectCallback,
		onselected,
		onchange,
		menuButtonContent: selectMenuButtonContent
	}: Props = $props();

	const i18n = getLocale();
	const fieldLabel = $derived(label ?? i18n.text('Options'));
	const fieldPlaceholder = $derived(placeholder ?? i18n.text('Select…'));
	let triggerElement: HTMLButtonElement;
	let chipsElement = $state<HTMLUListElement>();
	let createdItems = $state.raw<SelectItem[]>([]);
	const defaults = untrack(() => ({
		value,
		values: [...values]
	}));
	const chipKeys = new RowKeys();
	const chips = $derived(chipKeys.rows(values));
	const visibleChips = withExits(
		() => chips,
		(chip) => chip.uid,
		() => !!multiple
	);
	const searchEnabled = $derived(searchable || !!loadOptions || creatable);
	const listbox = $derived(multiple || searchEnabled);
	const hasSelection = $derived(multiple ? values.length > 0 : !!value);
	const optionsByValue = $derived(
		indexMenuItems(createdItems.length ? [...options, ...createdItems] : options)
	);
	const submittedItems = $derived(
		name ? (multiple ? values : value ? [value] : []).filter(canRemove) : []
	);
	const displayValue = $derived(
		multiple
			? values.length
				? i18n.text('{count} selected', { count: values.length })
				: fieldPlaceholder
			: (value?.label ?? fieldPlaceholder)
	);

	function setValues(items: SelectItem[]) {
		values = items;
		onchange?.(items);
	}

	function onselect(item: SelectItem) {
		if (multiple) {
			const index = selectedIndex(item);
			setValues(index < 0 ? [...values, item] : values.filter((_, position) => position !== index));
			return;
		}
		value = item;
		(selectCallback ?? onselected)?.(item);
	}

	function selectedIndex(item: SelectItem) {
		const exact = values.indexOf(item);
		if (exact >= 0) return exact;
		const options = optionsByValue.get(item.value ?? null);
		return values.findIndex((selected) =>
			sameMenuSelection(item, selected, options, !!loadOptions || creatable)
		);
	}

	function create(label: string) {
		const item = oncreate ? oncreate(label) : { label, value: label };
		if (item && !item.disabled) createdItems = [...createdItems, item];
		return item;
	}

	function canRemove(item: SelectItem) {
		const options = optionsByValue.get(item.value ?? null);
		const option =
			options?.find((option) => option === item) ??
			options?.find((option) =>
				sameMenuSelection(item, option, options, !!loadOptions || creatable)
			);
		return !(option ?? item).disabled;
	}

	function listenForReset(button: HTMLButtonElement, close: () => void) {
		return syncFormReset(button, () => {
			if (multiple) values = [...defaults.values];
			else value = defaults.value;
			close();
		});
	}

	async function remove({ it: item, i, uid }: Chip, button: HTMLButtonElement) {
		if (disabled || chips[i]?.uid !== uid || !canRemove(item)) return;
		const owner = button.getRootNode() as Document | ShadowRoot;
		const wasFocused = owner.activeElement === button;
		const removableButtons = 'li:not([inert]) button:enabled';
		const index =
			wasFocused && chipsElement
				? Array.from(chipsElement.querySelectorAll(removableButtons)).indexOf(button)
				: -1;
		chipKeys.remove(item, uid);
		setValues(values.filter((_, index) => index !== i));
		if (!wasFocused) return;
		await tick();
		const buttons = chipsElement?.querySelectorAll<HTMLButtonElement>(removableButtons);
		const next = buttons?.[Math.min(index, buttons.length - 1)] ?? triggerElement;
		next?.focus({ preventScroll: true });
	}

	function onChipKeydown(event: KeyboardEvent & { currentTarget: HTMLButtonElement }, chip: Chip) {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') event.stopPropagation();
		if (isCompositionKey(event) || (event.key !== 'Backspace' && event.key !== 'Delete')) return;
		event.preventDefault();
		void remove(chip, event.currentTarget);
	}

	onMount(() => {
		if (!multiple && selectedItemIndex >= 0) {
			defaults.value = options[selectedItemIndex];
			value = defaults.value;
		}
	});
</script>

{#snippet trigger(toggle: () => void, close: () => void, isOpen: boolean, popupId: string)}
	<button
		type="button"
		class="select-trigger"
		class:sl-control={!multiple}
		class:multi-trigger={multiple}
		onclick={toggle}
		bind:this={triggerElement}
		use:listenForReset={close}
		{form}
		{disabled}
		aria-haspopup={listbox ? 'listbox' : 'menu'}
		aria-expanded={isOpen}
		aria-controls={isOpen ? popupId : undefined}
	>
		{#if selectMenuButtonContent}
			{@render selectMenuButtonContent()}
		{:else}
			<span class="sl-field-content">
				{#if fieldLabel}<span class="sl-field-label">{fieldLabel}</span>{/if}
				<span class="value-row">
					{#if !multiple && value?.icon}
						<span class="value-icon" aria-hidden="true">
							{#if 'family' in value.icon}
								<i class="{value.icon.family} {value.icon.id}"></i>
							{:else}
								{@const Icon = value.icon}
								<Icon />
							{/if}
						</span>
					{/if}
					<span
						class="value"
						aria-live={multiple ? 'polite' : undefined}
						class:sl-placeholder={!hasSelection}
					>
						{displayValue}
					</span>
					<span class="arrow" class:flip={isOpen} aria-hidden="true">
						<AngleDownIcon />
					</span>
				</span>
			</span>
		{/if}
	</button>
{/snippet}

<div class="sl-field {klass}" class:disabled>
	{#each submittedItems as item, index (index)}
		<input type="hidden" {name} {form} {disabled} value={String(item.value ?? '')} />
	{/each}
	<MenuPanel
		items={options}
		{onselect}
		{disabled}
		placement={listbox ? 'below' : 'cover'}
		minWidth={0}
		searchLabel={searchEnabled
			? fieldLabel
				? i18n.text('Search {label}', { label: fieldLabel })
				: i18n.text('Search options')
			: undefined}
		{loadOptions}
		{debounce}
		{cacheSize}
		{cacheTTL}
		{cacheKey}
		{loading}
		virtual={virtual ?? 'auto'}
		additionalItems={createdItems}
		oncreate={creatable ? create : undefined}
		selectedItem={multiple ? undefined : value}
		selectedItems={multiple ? values : undefined}
	>
		{#snippet menuButton({ toggle, close, isOpen, popupId })}
			{#if multiple}
				<div class="sl-control multi-control">
					{@render trigger(toggle, close, isOpen, popupId)}
					<ul
						class="selection-chips"
						role="list"
						aria-label={fieldLabel
							? i18n.text('Selected {label}', { label: fieldLabel })
							: i18n.text('Selected options')}
						aria-hidden={!values.length || undefined}
						bind:this={chipsElement}
					>
						{#each visibleChips.rows as chip (chip.uid)}
							{@const item = chip.it}
							{@const removable = canRemove(item)}
							{@const exiting = visibleChips.exiting(chip.uid)}
							<li
								class="selection-chip"
								class:removable
								inert={exiting}
								aria-hidden={exiting || undefined}
								{@attach visibleChips.exit(chip.uid)}
							>
								<span>{item.label}</span>
								{#if removable}
									<button
										type="button"
										class="unstyle-button"
										aria-label={i18n.text('Remove {label}', { label: item.label })}
										{disabled}
										onmousedown={isOpen
											? (event) => {
													if (event.button === 0) event.preventDefault();
												}
											: undefined}
										onclick={(event) => void remove(chip, event.currentTarget)}
										onkeydown={(event) => onChipKeydown(event, chip)}
									>
										<span aria-hidden="true"><TimesIcon /></span>
									</button>
								{/if}
							</li>
						{/each}
					</ul>
				</div>
			{:else}
				{@render trigger(toggle, close, isOpen, popupId)}
			{/if}
		{/snippet}
	</MenuPanel>
</div>

<style lang="sass">
.select-trigger
	display: flex
	align-items: center
	gap: var(--spacing-f2)
	text-align: start
	cursor: pointer
	touch-action: manipulation

	@media (pointer: coarse)
		min-block-size: var(--sl-touch-target)

	&:disabled
		cursor: not-allowed

	.value-row
		display: flex
		align-items: center
		gap: var(--spacing-f2)

	.value
		flex: 1
		min-width: 0
		overflow: hidden
		text-overflow: ellipsis
		white-space: nowrap

	.arrow, .value-icon
		display: flex
		flex: none
		fill: currentColor
		width: var(--select-item-icon-size, 1.125rem)
		height: var(--select-item-icon-size, 1.125rem)
		max-height: 1lh

	.arrow
		color: var(--hint-color)

		@media (prefers-reduced-motion: no-preference)
			transition: transform var(--sl-duration) var(--sl-ease), color var(--sl-duration)

		&.flip
			color: var(--accent)
			transform: rotate(180deg)

.multi-control
	padding: 0

.multi-trigger
	width: 100%
	min-width: 0
	padding: var(--input-vertical-spacing) var(--input-horizontal-spacing)
	border: none
	border-radius: inherit
	background: transparent
	color: inherit
	font: inherit

	&:focus-visible
		outline: var(--sl-focus-ring)
		outline-offset: -2px

.selection-chips
	display: flex
	flex-wrap: wrap
	gap: var(--spacing-f2)
	margin: 0
	padding: 0 var(--input-horizontal-spacing)
	list-style: none

	&:has(.selection-chip)
		padding-block-end: var(--input-vertical-spacing)

.selection-chip
	@media (forced-colors: active)
		outline: 1px solid ButtonText
		outline-offset: -1px

	display: inline-flex
	align-items: center
	gap: .25em
	min-width: 0
	max-width: 100%
	padding: .125em .625em
	border-radius: 999px
	background: var(--accent-soft)
	color: var(--input-text-color, var(--text-color))
	font-size: .875em
	overflow-wrap: anywhere

	@media (prefers-reduced-motion: no-preference)
		transition: var(--sl-duration) linear
		transition-property: opacity, translate

		&[inert]
			opacity: 0
			translate: 0 3px

		@starting-style
			opacity: 0
			translate: 0 3px

	> span
		min-width: 0

	&.removable
		padding-inline-end: .125em

	button
		display: grid
		place-items: center
		flex: none
		width: max(24px, 1.75em)
		aspect-ratio: 1
		border-radius: 50%
		color: inherit
		touch-action: manipulation

		@media (pointer: coarse)
			width: var(--sl-touch-target)

		&:hover:enabled
			background: color-mix(in srgb, currentColor 12%, transparent)

		&:enabled:active
			background-color: var(--sl-pressed)

		&:focus-visible
			outline: var(--sl-focus-ring)
			outline-offset: -2px

		&:disabled
			cursor: not-allowed

		span
			display: grid

		:global(svg)
			width: 1.125em
			fill: currentColor
</style>

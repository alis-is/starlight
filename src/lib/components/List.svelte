<script lang="ts" generics="T">
	import { getLocale } from '../internal/locale.ts';
	import { tick, type Snippet } from 'svelte';
	import { RowKeys } from '../internal/row-keys.ts';
	import { rowMotion, withExits } from '../internal/with-exits.svelte.ts';
	import '../internal/row-motion.css';
	import Button from './Button.svelte';
	import EmptyState from './EmptyState.svelte';
	import TimesIcon from '../la/icons/times-solid.svelte';
	import PlusIcon from '../la/icons/plus-solid.svelte';

	interface Props {
		items?: T[];
		/** A stable identity when the parent rebuilds objects on update. */
		itemKey?: (item: T) => unknown;
		/** Show the search box. */
		searchable?: boolean;
		searchPlaceholder?: string;
		/** String used for searching and default display. */
		text?: (item: T) => string;
		/** Custom match predicate (overrides `text`-based contains match). */
		filterFn?: (item: T, query: string) => boolean;
		/** Show an add-item input + button. */
		addable?: boolean;
		addPlaceholder?: string;
		/** Called with the typed text; parent is responsible for appending. */
		onadd?: (text: string) => void;
		/** When set, each row shows a remove button. */
		onremove?: (item: T, index: number) => void;
		onselect?: (item: T, index: number) => void;
		/** Custom row renderer. */
		item?: Snippet<[{ item: T; index: number }]>;
		empty?: Snippet;
		class?: string;
	}

	const i18n = getLocale();
	let {
		items = $bindable([]),
		itemKey,
		searchable = true,
		searchPlaceholder = i18n.text('Search…'),
		text = (item: T) => String(item),
		filterFn,
		addable = false,
		addPlaceholder = i18n.text('Add item…'),
		onadd,
		onremove,
		onselect,
		item,
		empty,
		class: klass = ''
	}: Props = $props();

	const id = $props.id();
	let query = $state('');
	let draft = $state('');

	let list: HTMLDivElement;
	let removing: number | undefined;
	const animationLimit = 16;
	const keys = new RowKeys();
	const rows = $derived(keys.rows(items, itemKey));
	const filtering = $derived(query.trim() !== '');
	const animateRows = $derived(items.length <= animationLimit);
	const visible = $derived.by(() => {
		if (!filtering) return rows;
		const needle = query.toLowerCase();
		return rows.filter(({ it }) =>
			filterFn ? filterFn(it, query) : text(it).toLowerCase().includes(needle)
		);
	});

	const shown = withExits(
		() => visible,
		(row) => row.uid,
		(count) => animateRows && count <= animationLimit,
		() => removing
	);
	const placeholder = withExits(
		() => (visible.length ? [] : [true]),
		() => true
	);

	async function remove(button: HTMLButtonElement, index: number) {
		const row = shown.rows[index];
		const { it, i, uid } = row;
		index = visible.indexOf(row);
		const focused = document.activeElement === button;
		const identity = itemKey ? itemKey(it) : it;
		const count = items.length;
		removing = uid;
		onremove?.(it, i);
		if (items.length === count - 1) keys.remove(identity, uid);
		await tick();
		if (removing === uid) removing = undefined;
		if (!focused) return;
		if (!list || (document.activeElement !== button && document.activeElement !== document.body))
			return;
		if (button.isConnected && !button.closest('[inert]')) return;
		const remaining = list.querySelectorAll<HTMLButtonElement>(
			':scope > .sl-list-items:not([inert]) > li:not([inert]) > .sl-list-item > .sl-list-remove'
		);
		const target =
			remaining[index] ??
			remaining[index - 1] ??
			list.querySelector<HTMLElement>('.sl-list-add input, .sl-list-empty:not([inert]) button') ??
			list.querySelector('input');
		target?.focus({ preventScroll: true });
		target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	}

	function add() {
		const value = draft.trim();
		if (!value) return;
		onadd?.(value);
		draft = '';
	}
</script>

<div class="sl-list {klass}" bind:this={list}>
	{#if searchable || (addable && onadd)}
		<div class="sl-list-controls">
			{#if searchable}
				<input
					class="sl-control sl-list-input search"
					type="search"
					placeholder={searchPlaceholder}
					bind:value={query}
					aria-label={i18n.text('Search list')}
				/>
			{/if}
			{#if addable && onadd}
				<div class="sl-list-add">
					<input
						class="sl-control sl-list-input"
						type="text"
						placeholder={addPlaceholder}
						bind:value={draft}
						onkeydown={(e) => e.key === 'Enter' && add()}
						aria-label={i18n.text('New item')}
					/>
					<Button
						type="button"
						class="sl-list-add-btn"
						onclick={add}
						disabled={!draft.trim()}
						aria-label={i18n.text('Add item')}
						style="--button-width: auto"
					>
						<PlusIcon />
					</Button>
				</div>
			{/if}
		</div>
	{/if}

	{#if shown.rows.length}
		<ul
			class="sl-list-items"
			class:defer-rows={!item && visible.length >= 100}
			class:removable={!!onremove}
			inert={!visible.length}
			role="list"
		>
			{#each shown.rows as { it, i, uid }, index (uid)}
				<!-- Avoid animating hundreds of simultaneous search results. -->
				<li {@attach rowMotion(shown, uid)}>
					<div class="sl-list-item" class:clickable={!!onselect}>
						{#if onselect}
							<div
								id="{id}-{uid}"
								class="sl-list-item-body"
								role="button"
								tabindex="0"
								onclick={() => onselect(it, i)}
								onkeydown={(event) => {
									if (
										event.target === event.currentTarget &&
										(event.key === 'Enter' || event.key === ' ')
									) {
										event.preventDefault();
										onselect(it, i);
									}
								}}
							>
								{#if item}{@render item({ item: it, index: i })}{:else}{text(it)}{/if}
							</div>
						{:else}
							<div id="{id}-{uid}" class="sl-list-item-body">
								{#if item}{@render item({ item: it, index: i })}{:else}{text(it)}{/if}
							</div>
						{/if}
						{#if onremove}
							<button
								class="sl-list-remove"
								type="button"
								aria-label={i18n.text('Remove item')}
								aria-describedby="{id}-{uid}"
								onclick={(event) => remove(event.currentTarget, index)}
							>
								<TimesIcon />
							</button>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	{/if}
	{#if placeholder.rows.length}
		<div class="sl-list-placeholder" {@attach rowMotion(placeholder, true)}>
			{#if empty}
				<div class="sl-list-empty">{@render empty()}</div>
			{:else if filtering}
				<EmptyState
					title={i18n.text('No matches')}
					description={i18n.text('Try a different search.')}
				/>
			{:else}
				<EmptyState title={i18n.text('No items')} />
			{/if}
		</div>
	{/if}
</div>

<style lang="sass">
.sl-list-placeholder
	display: grid

.sl-list
	display: flex
	flex-direction: column
	width: 100%
	color: var(--text-color)

	.sl-list-controls
		margin-block-end: var(--spacing-f2)
		display: flex
		flex-direction: column
		gap: var(--spacing-f2)

	.sl-list-add
		display: grid
		grid-template-columns: minmax(0, 1fr) auto
		gap: var(--spacing-f2)

		:global(.sl-list-add-btn)
			aspect-ratio: 1
			display: inline-flex
			align-items: center
			justify-content: center
			padding: 0
			width: auto

		:global(.sl-list-add-btn svg)
			width: 1.15rem
			height: 1.15rem

	.sl-list-items
		list-style: none
		margin: 0
		padding: 0
		overflow: auto
		--sl-list-remove-size: 0px

		&.removable
			--sl-list-remove-size: 2rem

			@media (pointer: coarse)
				--sl-list-remove-size: var(--sl-touch-target)

		// Skip offscreen text and icons. Keep custom snippets
		// in normal layout and leave theme padding and borders outside the estimate.
		&.defer-rows > li > .sl-list-item
			content-visibility: auto
			contain-intrinsic-block-size: auto max(1lh, var(--sl-list-remove-size))
			overflow-clip-margin: 4px

		> li:global(.sl-row-enter), > li:global(.sl-row-exit)
			display: grid
			grid-template-columns: minmax(0, 1fr)

		> li + li > .sl-list-item
			margin-block-start: var(--list-item-gap, 0)

		> li:last-child > .sl-list-item
			border-bottom: none

	.sl-list-item
		display: flex
		flex: none
		align-items: center
		gap: var(--spacing-f2)
		padding: var(--list-item-padding, var(--spacing-f2) var(--spacing))
		border-radius: var(--list-item-border-radius, 0)
		border-bottom: var(--list-item-border, 1px solid rgba(127, 127, 127, 0.2))
		@media (prefers-reduced-motion: no-preference)
			transition: background-color var(--sl-duration, 0.12s)

		&.clickable
			&:has(.sl-list-item-body:focus-visible)
				background-color: color-mix(in srgb, var(--text-color) 6%, transparent)

			@media (hover: hover)
				&:hover
					background-color: color-mix(in srgb, var(--text-color) 6%, transparent)

			&:has(.sl-list-item-body:active)
				background-color: var(--sl-pressed)

			.sl-list-item-body
				cursor: pointer

				@media (pointer: coarse)
					min-block-size: var(--sl-touch-target)
					align-content: center

				&:focus-visible
					outline: var(--sl-focus-ring, 2px solid var(--accent))
					outline-offset: 2px

		.sl-list-item-body
			flex: 1
			min-width: 0
			overflow-wrap: anywhere
			overflow: hidden
			text-overflow: ellipsis

	.sl-list-remove
		cursor: pointer
		flex: none
		background: none
		border: none
		display: inline-flex
		align-items: center
		justify-content: center
		width: var(--sl-list-remove-size)
		height: var(--sl-list-remove-size)

		border-radius: calc(var(--border-radius) / 2)
		color: var(--hint-color)
		@media (prefers-reduced-motion: no-preference)
			transition: background-color var(--sl-duration, 0.12s), color var(--sl-duration, 0.12s)

		@media (hover: hover)
			&:hover
				color: var(--text-color)
				background-color: color-mix(in srgb, var(--text-color) 12%, transparent)

		&:focus-visible
			color: var(--text-color)
			background-color: color-mix(in srgb, var(--text-color) 12%, transparent)
			outline: var(--sl-focus-ring, 2px solid var(--accent))
			outline-offset: 2px

		&:enabled:active
			background-color: var(--sl-pressed)

		:global(svg)
			width: 1.05rem
			height: 1.05rem
			fill: currentColor

	.sl-list-empty
		padding: var(--spacing)
		text-align: center
</style>

<script lang="ts">
	import './spin.css';
	import {
		viewportBounds,
		verticalSpace,
		place,
		afterFade,
		watchDismissal,
		observePosition
	} from './position.ts';
	import { tick, untrack } from 'svelte';
	import { isCompositionKey } from './composition.ts';
	import { getLocale } from './locale.ts';
	import {
		groupMenuItems,
		indexMenuItems,
		sameMenuItem,
		sameMenuSelection,
		type recentGroup,
		type MenuEntry,
		type MenuGroup
	} from './menu-items.ts';
	import { layoutMenuGroups, windowMenuGroups } from './menu-window.ts';
	import type { MenuItem } from '../types.ts';
	import type { LoadOptions, MenuProps, SearchEvent } from './menu-props.ts';

	type Direction = 'first' | 'last';
	type LoadSource = { load: LoadOptions | undefined; cacheKey: string | number | undefined };
	type LoadRequest = { source: LoadSource; query: string; attempt: number };
	type LoadState = { request: LoadRequest; items: MenuItem[] | false };
	type Props = Omit<MenuProps, 'menuButtonContent' | 'menu_button' | 'menu_item' | 'recentItems'> &
		Required<Pick<MenuProps, 'menuButton'>> & { recent?: ReturnType<typeof recentGroup> };

	let {
		align,
		items = [],
		disabled = false,
		placement = 'below',
		minWidth = 150,
		searchLabel,
		editable = false,
		loadOptions,
		debounce = 0,
		cacheSize = 0,
		cacheTTL = Infinity,
		cacheKey,
		loading = false,
		virtual = false,
		additionalItems = [],
		recent,
		oncreate,
		selectedItem,
		selectedItems,
		menuButton,
		menuItem,
		itemContent,
		onselect
	}: Props = $props();

	const popupId = $props.id();
	const i18n = getLocale();
	const GAP = 4;
	let ownerElement: HTMLDivElement;
	let menuElement = $state<HTMLDivElement>();
	let menuList = $state<HTMLDivElement>();
	let filtering = $state(false);
	let searchInput = $state<HTMLInputElement>();
	let composingInput: HTMLInputElement | undefined;
	let retryButton = $state<HTMLButtonElement>();
	let trigger: HTMLElement | null;
	let isOpen = $state(false);
	let mounted = $state(false);
	let openAbove = $state(false);
	let query = $state('');
	let activeIndex = $state(-1);
	let openDirection: Direction | undefined;
	let result = $state.raw<LoadState>();
	let attempt = $state(0);
	let rowHeight = $state(0);
	let listHeight = $state(0);
	let scrollTop = $state(0);
	const multiple = $derived(selectedItems !== undefined);
	const selectedByValue = $derived(indexMenuItems(selectedItems ?? []));
	const listbox = $derived(multiple || !!searchLabel || editable);
	const requestQuery = $derived(query.trim());
	const searchTerm = $derived(requestQuery.toLowerCase());
	const source = $derived<LoadSource>({ load: loadOptions, cacheKey });
	const cache = $derived(
		source.load && Number.isFinite(cacheSize) && cacheSize >= 1 && cacheTTL > 0
			? new Map<string, { items: MenuItem[]; loadedAt: number }>()
			: undefined
	);
	const request = $derived<LoadRequest>({ source, query: requestQuery, attempt });
	const currentItems = $derived(result?.request === request ? result?.items : undefined);
	const busy = $derived(loading || (!!loadOptions && currentItems === undefined));
	const failed = $derived(currentItems === false && !loading);
	const baseItems = $derived(loadOptions ? currentItems || [] : items);
	const sourceItems = $derived(
		additionalItems.length
			? [
					...baseItems,
					...additionalItems.filter(
						(created) =>
							(!loadOptions || created.label.toLowerCase().includes(searchTerm)) &&
							!baseItems.some(
								(item) =>
									item.label === created.label &&
									item.group === created.group &&
									sameMenuItem(item, created)
							)
					)
				]
			: baseItems
	);
	const sourceByValue = $derived(indexMenuItems(sourceItems));
	const createItem = $derived(
		oncreate &&
			searchTerm &&
			!busy &&
			!failed &&
			!sourceItems.some(({ label, hidden }) => !hidden && label.trim().toLowerCase() === searchTerm)
			? { label: requestQuery, value: requestQuery }
			: undefined
	);
	const groups = $derived.by<MenuGroup[]>(() => {
		const groups = groupMenuItems(busy || failed ? [] : sourceItems, loadOptions ? '' : searchTerm);
		if (createItem)
			groups.push({
				entries: [{ item: createItem, index: sourceItems.length }],
				key: sourceItems.length
			});
		return !searchTerm && recent
			? recent(groups, sourceByValue, i18n.text('Recent searches'))
			: groups;
	});
	const visibleItems = $derived(groups.flatMap((group) => group.entries));
	const optionCount = $derived(visibleItems.length);
	const showFeedback = $derived(busy || failed || !optionCount);
	const message = $derived.by(() => {
		if (busy) return i18n.text('Loading options…');
		if (failed) return i18n.text('Could not load options.');
		if (!optionCount)
			return i18n.text(searchTerm ? 'No matching options.' : 'No options available.');
		if (searchTerm || loadOptions)
			return optionCount === 1
				? i18n.text('1 option')
				: i18n.text('{count} options', { count: optionCount });
		return '';
	});
	const virtualized = $derived(
		!menuItem && !itemContent && (virtual === 'auto' ? sourceItems.length >= 100 : virtual)
	);
	const usesActiveDescendant = $derived(!!searchLabel || editable || virtualized);
	const layout = $derived(virtualized ? layoutMenuGroups(groups) : undefined);
	const activeRow = $derived(layout?.optionRows[activeIndex]);
	const renderedGroups = $derived(
		layout
			? windowMenuGroups(layout.rows, rowHeight || 40, scrollTop, listHeight, activeRow)
			: groups
	);
	const activeOption = $derived(visibleItems[activeIndex]);
	const activeOptionId = $derived(
		isOpen && usesActiveDescendant && activeOption && !activeOption.item.disabled
			? `${popupId}-${activeOption.index}`
			: undefined
	);

	function position() {
		if (!menuElement) return;
		const owner = ownerElement.getBoundingClientRect();
		const bounds = viewportBounds(menuElement);
		const { width: maxWidth, height: maxHeight, px, zoom } = bounds;
		const below = placement === 'below';
		const space = verticalSpace(owner, bounds, GAP);
		// Expanding to the full viewport even for a single layout can clamp a scrolled
		// list to the wrong end when the last option is active.
		const cap = below ? Math.min(maxHeight, Math.max(0, space.top, space.bottom)) : maxHeight;
		menuElement.style.setProperty('--viewport-width', px(maxWidth));
		menuElement.style.setProperty('--available-height', px(cap));
		menuElement.style.width = placement === 'cover' ? px(owner.width) : '';
		menuElement.style.minWidth = below
			? px(Math.min(Math.max(owner.width, minWidth * zoom), maxWidth))
			: '';

		const width = menuElement.offsetWidth * zoom;
		const height = menuElement.offsetHeight * zoom;
		const rightAligned = align === 'right' || (!align && menuElement.dir === 'rtl');
		const left = rightAligned && below ? owner.right - width : owner.left;
		openAbove = below && height > space.bottom && space.top > space.bottom;
		const top = !below ? owner.top : openAbove ? owner.top - GAP - height : owner.bottom + GAP;
		place(menuElement, bounds, left, top, width, height);
	}

	function isSelected(item: MenuItem) {
		if (item === createItem) return false;
		const matches = (other: MenuItem) =>
			sameMenuSelection(
				item,
				other,
				sourceByValue.get(item.value ?? null),
				!!loadOptions || !!oncreate
			);
		return selectedItems
			? (selectedByValue.get(item.value ?? null)?.some(matches) ?? false)
			: selectedItem !== undefined && matches(selectedItem);
	}

	function focusableItems() {
		if (!menuList) return [];
		return Array.from(
			menuList.querySelectorAll<HTMLElement>('[role="menuitem"], [role="option"], button, a[href]')
		).filter((item) => !item.matches(':disabled, [aria-disabled="true"], [hidden]'));
	}

	function focusTarget() {
		return searchInput ?? (editable ? trigger : menuList);
	}

	function close(restoreFocus = false) {
		if (!isOpen) return;
		filtering = false;
		composingInput = undefined;
		isOpen = false;
		if (restoreFocus) trigger?.focus({ preventScroll: true });
	}

	// Escape clipping ancestors while staying inside a modal dialog's focus boundary.
	function portal(node: HTMLElement) {
		node.dir = getComputedStyle(ownerElement).direction;
		const density = ownerElement.closest<HTMLElement>('[data-sl-density]')?.dataset.slDensity;
		if (density) node.dataset.slDensity = density;
		const theme = ownerElement.closest<HTMLElement>('[data-sl-theme]');
		if (theme) {
			node.dataset.slTheme = theme.dataset.slTheme;
			for (const key of theme.style) {
				if (key.startsWith('--') || key === 'font-family' || key === 'font-size')
					node.style.setProperty(key, theme.style.getPropertyValue(key));
			}
		}
		(ownerElement.closest('dialog,[popover]') ?? document.body).append(node);

		const onOutside = (event: Event) => {
			const target = event.target as Node;
			if (!ownerElement.contains(target) && !node.contains(target)) close();
		};
		const onKey = (event: KeyboardEvent) => {
			if (!isOpen || isComposing(event)) return;
			if (event.key === 'Escape') {
				event.preventDefault();
				event.stopPropagation();
				close(true);
			}
			if (event.key !== 'Tab') return;
			const current = document.activeElement;
			if (failed && retryButton && !event.shiftKey && current !== retryButton) {
				event.preventDefault();
				retryButton.focus();
				return;
			}
			if (event.shiftKey && current === retryButton) {
				event.preventDefault();
				focusTarget()?.focus({ preventScroll: true });
				return;
			}
			// Start native Tab navigation from the trigger even though the menu is portalled.
			close(node.contains(current));
		};
		const stop = observePosition(ownerElement, node, () => {
			if (isOpen) position();
		});
		const stopDismissal = watchDismissal(onOutside, onKey, true);
		return {
			destroy() {
				stop();
				stopDismissal();
				node.remove();
			}
		};
	}

	async function open(direction?: Direction, initialQuery = '') {
		if (disabled || isOpen) return;

		const current = document.activeElement;
		trigger =
			current instanceof HTMLElement && ownerElement.contains(current)
				? current
				: ownerElement.querySelector('input, button, a[href], [tabindex]');
		query = initialQuery;
		attempt += 1;
		activeIndex = -1;
		openDirection = direction;
		scrollTop = 0;
		if (menuList) menuList.scrollTop = 0;
		mounted = true;
		isOpen = true;
		await tick();
		if (!isOpen || !menuList) return;

		position();
		if (usesActiveDescendant) {
			if (selectedItems?.length || selectedItem)
				activeIndex = visibleItems.findIndex(({ item }) => !item.disabled && isSelected(item));
			if (direction || initialQuery || (!searchInput && !editable && activeIndex < 0))
				moveActive(direction === 'last' ? -1 : 1, -1);
			else scrollToOption(activeIndex);
			focusTarget()?.focus({ preventScroll: true });
		} else if (!editable) {
			const entries = focusableItems();
			const currentItem = direction
				? undefined
				: entries.find(
						(item) => item.getAttribute(listbox ? 'aria-selected' : 'aria-current') === 'true'
					);
			(currentItem ?? entries.at(direction === 'last' ? -1 : 0) ?? menuList).focus();
		}
	}

	function toggle() {
		if (isOpen) close(true);
		else void open();
	}

	function select(item: MenuItem, index: number) {
		if (!isOpen || disabled || item.disabled || (index >= 0 && (busy || failed))) return;
		const creating = item === createItem;
		const selected = creating ? oncreate?.(item.label) : item;
		if (!selected || selected.disabled) return;
		if (!multiple) close(true);
		else if (usesActiveDescendant) {
			if (creating) {
				void updateQuery('');
				searchInput?.focus({ preventScroll: true });
			} else if (activeOption?.index !== index)
				activeIndex = visibleItems.findIndex((option) => option.index === index);
			if (virtualized && !searchInput) menuList?.focus({ preventScroll: true });
		}
		(selected.onclick ?? selected.click)?.();
		onselect?.(selected);
	}

	function onTriggerKeydown(event: KeyboardEvent) {
		if (
			disabled ||
			editable ||
			event.defaultPrevented ||
			isComposing(event) ||
			(event.key !== 'ArrowDown' && event.key !== 'ArrowUp')
		)
			return;
		event.preventDefault();
		void open(event.key === 'ArrowDown' ? 'first' : 'last');
	}

	function onMenuKeydown(event: KeyboardEvent) {
		if (searchLabel || editable || isComposing(event)) return;
		const { key } = event;
		const typeahead =
			key.length === 1 && key !== ' ' && !event.ctrlKey && !event.altKey && !event.metaKey;
		if (virtualized && (key === 'Enter' || key === ' ')) {
			event.preventDefault();
			if (activeOption) select(activeOption.item, activeOption.index);
			return;
		}
		const edge = key === 'Home' || key === 'End';
		const prefix = typeahead ? key.toLowerCase() : '';
		const step = key === 'ArrowUp' || key === 'End' ? -1 : 1;
		if (!edge && !typeahead && key !== 'ArrowUp' && key !== 'ArrowDown') return;
		if (virtualized) {
			event.preventDefault();
			moveActive(step, edge ? -1 : activeIndex, prefix);
			return;
		}
		const entries = focusableItems();
		if (!entries.length) return;
		const focused = edge ? -1 : entries.indexOf(document.activeElement as HTMLElement);
		let index = focused < 0 && step === -1 ? 0 : focused;
		for (let examined = 0; examined < entries.length; examined++) {
			index = (index + step + entries.length) % entries.length;
			const entry = entries[index];
			if (!prefix || entry.textContent?.trim().toLowerCase().startsWith(prefix)) {
				event.preventDefault();
				entry.focus();
				return;
			}
		}
	}

	function moveActive(step: 1 | -1, from = activeIndex, prefix = '') {
		const count = visibleItems.length;
		let index = from < 0 && step === -1 ? 0 : from;
		for (let examined = 0; examined < count; examined += 1) {
			index = (index + step + count) % count;
			const { item } = visibleItems[index];
			if (item.disabled || (prefix && !item.label.toLowerCase().startsWith(prefix))) continue;
			activeIndex = index;
			scrollToOption(index);
			return;
		}
	}

	// A late row measurement or an updated viewport can move the keyboard
	// target out of view. Leave independent pointer scrolling alone.
	$effect(() => {
		if (isOpen && virtualized && rowHeight && listHeight)
			untrack(() => scrollToOption(activeIndex));
	});

	// Virtual rows and their scrollport share one observer, mounted only while windowing.
	function measureRows(probe: HTMLElement) {
		const observer = new ResizeObserver((entries) => {
			for (const { target, contentRect } of entries) {
				if (target === probe) rowHeight = contentRect.height;
				else listHeight = contentRect.height;
			}
		});
		observer.observe(probe);
		// With preloaded options the probe mounts before the list's bind:this runs.
		observer.observe(probe.closest('.menu-list')!);
		return { destroy: () => observer.disconnect() };
	}

	function scrollToOption(index: number) {
		const row = layout?.optionRows[index];
		if (row !== undefined && menuList) {
			const height = rowHeight || 40;
			const top = row * height;
			const scroll = menuList.scrollTop;
			const bottom = top + height - menuList.clientHeight;
			if (top < scroll) menuList.scrollTop = top;
			else if (bottom > scroll) menuList.scrollTop = bottom;
			scrollTop = menuList.scrollTop;
			return;
		}
		const option = visibleItems[index];
		if (option)
			document.getElementById(`${popupId}-${option.index}`)?.scrollIntoView({ block: 'nearest' });
	}

	async function updateQuery(value: string) {
		if (!isOpen) {
			await open(undefined, value);
			return;
		}
		const previousTerm = loadOptions ? requestQuery : searchTerm;
		query = value;
		const term = loadOptions ? requestQuery : searchTerm;
		if (term === previousTerm) return;
		attempt += 1;
		openDirection = undefined;
		activeIndex = visibleItems.findIndex(({ item }) => !item.disabled);
		if (menuList) menuList.scrollTop = 0;
		scrollTop = 0;
		if (!loadOptions) {
			await tick();
			if (isOpen && searchTerm === term) {
				position();
				filtering = true;
			}
		}
	}

	function finishFiltering(event: AnimationEvent) {
		if (event.target === event.currentTarget) filtering = false;
	}

	const searchInputEvents = {
		oninput(event: SearchEvent) {
			if (
				composingInput !== event.currentTarget &&
				!(event instanceof InputEvent && event.isComposing)
			)
				void updateQuery(event.currentTarget.value);
		},
		oncompositionstart(event: SearchEvent) {
			composingInput = event.currentTarget;
		},
		oncompositionend(event: SearchEvent) {
			composingInput = undefined;
			void updateQuery(event.currentTarget.value);
		},
		onblur() {
			composingInput = undefined;
		}
	};

	function isComposing(event: KeyboardEvent) {
		return (composingInput && event.target === composingInput) || isCompositionKey(event);
	}

	function onInputKeydown(event: KeyboardEvent) {
		if (isComposing(event) || event.defaultPrevented) return;
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			const step = event.key === 'ArrowDown' ? 1 : -1;
			if (isOpen) {
				openDirection = step === 1 ? 'first' : 'last';
				moveActive(step);
			} else void open(step === 1 ? 'first' : 'last');
		} else if (event.key === 'Enter' && isOpen && (!editable || activeOption)) {
			event.preventDefault();
			if (activeOption) select(activeOption.item, activeOption.index);
		}
	}

	function retry() {
		focusTarget()?.focus({ preventScroll: true });
		attempt += 1;
	}

	$effect(() => {
		if (!isOpen || disabled || !loadOptions) return;
		const current = request;
		const { query: term } = current;
		const load = loadOptions;
		const delay = term.length && Number.isFinite(debounce) ? debounce : 0;
		const results = cache;
		const limit = Math.floor(cacheSize);
		const ttl = cacheTTL;
		const isCurrent = () => isOpen && !disabled && current === request;
		const show = async (items: MenuItem[]) => {
			result = { request: current, items };
			activeIndex = -1;
			await tick();
			if (!isCurrent()) return;
			if (term) filtering = true;
			if (usesActiveDescendant) moveActive(openDirection === 'last' ? -1 : 1, -1);
			else if (document.activeElement === menuList)
				focusableItems()
					.at(openDirection === 'last' ? -1 : 0)
					?.focus();
		};
		const cached = results?.get(term);
		if (cached && results) {
			results.delete(term);
			if (Date.now() - cached.loadedAt < ttl) {
				results.set(term, cached);
				void show(cached.items);
				return;
			}
		}
		const controller = new AbortController();
		const { signal } = controller;
		const fetchOptions = async () => {
			try {
				const items = await untrack(() => load(term, signal));
				if (signal.aborted || !isCurrent()) return;
				if (results) {
					const loadedAt = Date.now();
					if (results.size >= limit) {
						for (const [query, entry] of results) {
							if (loadedAt - entry.loadedAt >= ttl) results.delete(query);
						}
						if (results.size >= limit) results.delete(results.keys().next().value!);
					}
					results.set(term, { items, loadedAt });
				}
				void show(items);
			} catch {
				if (!signal.aborted && isCurrent()) result = { request: current, items: false };
			}
		};
		const timer = delay > 0 ? setTimeout(fetchOptions, delay) : undefined;
		if (timer === undefined) void fetchOptions();
		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	});

	$effect(() => {
		if (disabled) untrack(close);
	});

	// Keep the exiting popup in place until its fade ends. Reopening cancels removal.
	$effect(() => {
		if (!isOpen && menuElement)
			return afterFade(menuElement, () => {
				if (!isOpen) {
					mounted = false;
					result = undefined;
				}
			});
	});
</script>

<div class="container" bind:this={ownerElement} role="presentation" onkeydown={onTriggerKeydown}>
	{@render menuButton({
		open: () => void open(),
		close,
		toggle,
		isOpen,
		popupId,
		activeOptionId,
		updateQuery,
		searchInputEvents,
		onInputKeydown
	})}

	{#if mounted}
		<div
			class="menu-popover sl-card"
			class:above={openAbove}
			class:open={isOpen}
			inert={!isOpen}
			bind:this={menuElement}
			use:portal
		>
			{#if searchLabel}
				<input
					class="sl-control menu-search"
					type="text"
					role="combobox"
					aria-label={searchLabel}
					aria-expanded={isOpen}
					aria-autocomplete="list"
					aria-controls={popupId}
					aria-activedescendant={activeOptionId}
					autocomplete="off"
					placeholder={i18n.text('Search options…')}
					bind:this={searchInput}
					value={query}
					{...searchInputEvents}
					onkeydown={onInputKeydown}
				/>
			{/if}
			<div
				class="menu-list"
				class:filtering
				class:selectable={listbox || selectedItem !== undefined}
				id={popupId}
				role={listbox ? 'listbox' : 'menu'}
				aria-label={listbox ? i18n.text('Options') : undefined}
				aria-multiselectable={multiple ? true : undefined}
				aria-activedescendant={virtualized && !searchLabel && !editable
					? activeOptionId
					: undefined}
				aria-busy={busy || undefined}
				tabindex="-1"
				bind:this={menuList}
				onanimationend={finishFiltering}
				onscroll={virtualized
					? (event) => {
							scrollTop = event.currentTarget.scrollTop;
						}
					: undefined}
				onkeydown={onMenuKeydown}
				onmousedown={usesActiveDescendant
					? (event) => {
							if (event.target instanceof Element && event.target.closest('button'))
								event.preventDefault();
						}
					: undefined}
			>
				<div
					class="menu-groups"
					class:virtual-content={layout}
					style:height={layout ? `${layout.rows.length * (rowHeight || 40)}px` : undefined}
					style:--row-size={layout ? `${rowHeight || 40}px` : undefined}
				>
					{#if layout}
						<div class="virtual-measure" aria-hidden="true" use:measureRows></div>
					{/if}
					{#each renderedGroups as { key, label, entries, header } (key)}
						{#if label}
							<div class="menu-group" role="group" aria-label={label}>
								{#if !layout || header !== undefined}
									<div
										class="group-label"
										class:virtual-row={layout}
										style:--row={header}
										aria-hidden="true"
									>
										{label}
									</div>
								{/if}
								{@render renderItems(entries)}
							</div>
						{:else}
							{@render renderItems(entries)}
						{/if}
					{/each}
				</div>
			</div>
			<div class="menu-feedback" class:sl-sr-only={!showFeedback}>
				<div class="menu-status" class:error={failed} role="status">
					{#if busy}<span class="loading-indicator" aria-hidden="true"></span>{/if}
					{message}
				</div>
				{#if failed}
					<button
						type="button"
						class="menu-retry unstyle-button"
						bind:this={retryButton}
						onclick={retry}
					>
						{i18n.text('Retry')}
					</button>
				{/if}
			</div>
		</div>
	{/if}
</div>

{#snippet renderItems(entries: MenuEntry[])}
	{#each entries as { item, index, row, position } (index)}
		{#if menuItem}
			{@render menuItem({ select: () => select(item, index), item })}
		{:else}
			{@const selected = isSelected(item)}
			<button
				id={usesActiveDescendant ? `${popupId}-${index}` : undefined}
				type="button"
				class="menu-item unstyle-button"
				class:chosen={selected}
				class:active={usesActiveDescendant && activeOption?.index === index && !item.disabled}
				class:virtual-row={row !== undefined}
				style:--row={row}
				disabled={item.disabled}
				role={listbox ? 'option' : 'menuitem'}
				aria-selected={listbox ? selected : undefined}
				aria-current={!listbox && selected ? true : undefined}
				aria-posinset={position}
				aria-setsize={position === undefined ? undefined : optionCount}
				tabindex="-1"
				onclick={() => select(item, index)}
			>
				{#if item !== createItem && itemContent}
					{@render itemContent(item)}
				{:else}
					{#if item.icon}
						{#if 'family' in item.icon}
							<i class="menu-item-icon {item.icon.family} {item.icon.id}" aria-hidden="true"></i>
						{:else}
							{@const Icon = item.icon}
							<div class="menu-item-icon" aria-hidden="true"><Icon /></div>
						{/if}
					{/if}
					<span class="item-label">
						{item === createItem
							? i18n.text('Create “{label}”', { label: item.label })
							: item.label}
					</span>
				{/if}
			</button>
		{/if}
	{/each}
{/snippet}

<style lang="sass">
.container
	display: inline-block
	width: 100%
	min-inline-size: 0

	> :global(.owner)
		touch-action: manipulation

.menu-popover
	position: fixed
	// Above page content, but below the nav (z 50) and dialogs (z 100).
	z-index: var(--menu-z-index, 45)
	display: flex
	flex-direction: column
	padding: var(--menu-padding, var(--spacing-f2))
	border: var(--menu-border, 1px solid var(--frost-border-color))
	max-height: min(var(--menu-max-height, calc(100dvh - 2 * var(--spacing))), var(--available-height, 100dvh))
	max-width: min(var(--menu-max-width, 100dvw), var(--viewport-width, calc(100dvw - 16px)))
	overflow: hidden
	background: var(--menu-background-color)
	backdrop-filter: var(--menu-backdrop-filter, var(--blur-filter))
	box-shadow: var(--menu-box-shadow)
	opacity: 0

	&.open
		opacity: 1

	@media (prefers-reduced-motion: no-preference)
		--_duration: var(--menu-animation-duration, calc(var(--sl-exit) * var(--sl-duration)))
		scale: 1 .96
		transform-origin: center top
		transition: opacity var(--_duration) var(--sl-ease), scale var(--_duration) var(--sl-ease)

		&.above
			transform-origin: center bottom

		&.open
			--_duration: var(--menu-animation-duration, var(--sl-duration))
			scale: 1

			@starting-style
				opacity: 0
				scale: 1 .96

.menu-search
	flex: none
	min-inline-size: 0
	margin-bottom: var(--menu-item-gap, 2px)

	@media (pointer: coarse)
		font-size: max(1rem, var(--input-font-size, var(--font-size)))

.menu-list, .menu-group
	display: flex
	flex-direction: column
	gap: var(--menu-item-gap, 2px)

.menu-list
	min-inline-size: 0
	overflow-y: auto
	overscroll-behavior: contain

	&.filtering
		animation: filter-results 0s ease-out
		@media (prefers-reduced-motion: no-preference)
			animation-duration: var(--sl-duration)

@keyframes filter-results
	from
		opacity: .8

.menu-groups:not(.virtual-content)
	display: contents

.virtual-content
	position: relative
	flex: none

.virtual-measure, .virtual-row
	position: absolute
	inset-inline: 0
	box-sizing: border-box
	height: var(--sl-control-height)

	@media (pointer: coarse)
		min-height: var(--sl-touch-target)

.virtual-measure
	pointer-events: none
	visibility: hidden

.virtual-row
	top: calc(var(--row) * var(--row-size))

.group-label
	padding: var(--spacing-f2) var(--spacing)
	color: var(--hint-color)
	font-size: .85em
	font-weight: 600
	overflow-wrap: anywhere

	&.virtual-row
		display: flex
		align-items: center
		overflow: hidden

.menu-item
	display: flex
	flex: none
	align-items: center
	gap: var(--spacing-f2)
	width: 100%
	padding: var(--menu-item-padding, var(--spacing-f2) var(--spacing))
	justify-content: var(--menu-justify-content, flex-start)
	color: var(--text-color)
	text-align: start
	text-transform: none
	--_highlight: var(--menu-item-hover-background-color, color-mix(in srgb, var(--text-color) 7%, transparent))

	@media (prefers-reduced-motion: no-preference)
		transition: background-color var(--sl-duration)

	&:focus-visible:enabled
		background-color: var(--_highlight)

	@media (hover: hover)
		&:hover:enabled
			background-color: var(--_highlight)

	.selectable &.chosen
		color: var(--accent)
		font-weight: 600

		&::after
			opacity: 1

			@media (prefers-reduced-motion: no-preference)
				scale: 1

				@starting-style
					opacity: 0
					scale: .75

	&:focus-visible, &.active
		outline: var(--sl-focus-ring)
		outline-offset: -2px

		@media (forced-colors: active)
			outline-color: Highlight

	&:disabled
		cursor: not-allowed
		color: var(--hint-color)

		@media (forced-colors: active)
			color: GrayText

.item-label
	min-width: 0
	overflow: hidden
	text-overflow: ellipsis
	overflow-wrap: anywhere

	.virtual-row &
		white-space: nowrap

.menu-item-icon
	display: inline-flex
	flex: none
	fill: currentColor
	width: var(--menu-item-icon-size, var(--common-line-height))
	height: var(--menu-item-icon-size, var(--common-line-height))

.selectable .menu-item::after
	content: ""
	flex: none
	margin-inline: auto .25em
	width: .3em
	height: .6em
	border: solid currentColor
	border-width: 0 2px 2px 0
	rotate: 45deg
	opacity: 0

	@media (prefers-reduced-motion: no-preference)
		scale: .75
		transition: opacity var(--sl-duration) var(--sl-ease), scale var(--sl-duration) var(--sl-ease)

.menu-feedback, .menu-status
	display: flex
	align-items: center
	gap: var(--spacing-f2)
	min-inline-size: 0

.menu-feedback
	flex: none
	flex-wrap: wrap

	&:not(.sl-sr-only)
		padding: var(--menu-item-padding, var(--spacing-f2) var(--spacing))

.menu-status
	flex: 1 1 10ch
	color: var(--hint-color)
	overflow-wrap: anywhere

	&.error
		color: color-mix(in srgb, var(--error-color) 75%, var(--text-color))

.menu-item, .menu-retry
	border-radius: var(--menu-item-border-radius, calc(var(--border-radius) / 2))
	touch-action: manipulation

	&:enabled:active
		background-color: var(--sl-pressed)

.menu-retry
	max-inline-size: 100%
	min-block-size: max(24px, 1lh)
	padding-inline: var(--spacing-f2)
	background: var(--accent-soft)
	color: var(--accent)
	font-weight: 600
	white-space: normal
	overflow-wrap: anywhere

	&:hover
		color: var(--text-color)

	&:focus-visible
		outline: var(--sl-focus-ring)
		outline-offset: -2px

@media (pointer: coarse)
	.container > :global(.owner), .menu-item, .menu-search, .menu-retry
		min-block-size: var(--sl-touch-target)

.loading-indicator
	flex: none
	width: .85em
	aspect-ratio: 1
	border: 2px solid currentColor
	border-inline-end-color: transparent
	border-radius: 50%

@media (prefers-reduced-motion: no-preference)
	.loading-indicator
		animation: sl-spin .8s linear infinite

</style>

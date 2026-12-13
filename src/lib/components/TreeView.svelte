<script module lang="ts">
	export type TreeViewItem<T extends string | number = string> = {
		/** A value unique within the tree. */
		value: T;
		label: string;
		children?: readonly TreeViewItem<T>[];
		/** Disables this item and its descendants. */
		disabled?: boolean;
	};
</script>

<script lang="ts" generics="T extends string | number">
	import { tick, type Snippet } from 'svelte';
	import AngleRight from '../icons/angle-right.svelte';
	import { getLocale } from '../internal/locale.ts';

	type Node = {
		item: TreeViewItem<T>;
		parent?: Node;
		visible: boolean;
		disabled: boolean;
	};

	interface Props {
		items: readonly TreeViewItem<T>[];
		/** The selected item's value. */
		value?: T;
		/** The values of expanded branches. */
		expanded?: T[];
		label?: string;
		class?: string;
		onchange?: (value: T) => void;
		onexpand?: (expanded: T[]) => void;
		/** Called when an enabled item is activated with Enter or a double click. */
		onactivate?: (item: TreeViewItem<T>) => void;
		/** Visual content for a row. Its accessible name comes from the item label. */
		item?: Snippet<[{ item: TreeViewItem<T>; expanded: boolean; selected: boolean }]>;
	}

	let {
		items,
		value = $bindable(),
		expanded = $bindable([]),
		label,
		class: klass = '',
		onchange,
		onexpand,
		onactivate,
		item: renderItem
	}: Props = $props();

	const i18n = getLocale();
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- Row references are only read during focus changes.
	const elements = new Map<T, HTMLLIElement>();
	let root: HTMLUListElement;
	let activeValue = $state<T>();
	let search = '';
	let lastKeyTime = 0;
	const expandedValues = $derived(new Set(expanded));
	const tree = $derived.by(() => {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- This lookup is rebuilt in each derivation.
		const byValue = new Map<T, Node>();
		const visible: Node[] = [];

		function visit(items: readonly TreeViewItem<T>[], shown: boolean, parent?: Node) {
			for (const item of items) {
				const node = {
					item,
					parent,
					visible: shown,
					disabled: !!(item.disabled || parent?.disabled)
				};
				byValue.set(item.value, node);
				if (shown) visible.push(node);
				if (item.children?.length)
					visit(item.children, shown && expandedValues.has(item.value), node);
			}
		}

		visit(items, true);
		return { byValue, visible };
	});
	const tabStop = $derived.by(() => {
		let node = activeValue === undefined ? undefined : tree.byValue.get(activeValue);
		node ??= value === undefined ? undefined : tree.byValue.get(value);
		while (node && !node.visible) node = node.parent;
		return node ?? tree.visible[0];
	});

	function register(element: HTMLLIElement, key: T) {
		elements.set(key, element);
		return {
			destroy() {
				if (elements.get(key) === element) elements.delete(key);
			}
		};
	}

	// An external change can collapse or remove the focused row.
	$effect.pre(() => {
		const next = tabStop?.item.value;
		const doc = root?.ownerDocument;
		const focused = doc?.activeElement;
		const target = next === undefined ? root : elements.get(next);
		if (!doc || !focused || !root.contains(focused) || focused === target) return;
		void tick().then(() => {
			if (doc.activeElement !== focused && doc.activeElement !== doc.body) return;
			const key = tabStop?.item.value;
			(key === undefined ? root : elements.get(key))?.focus({ preventScroll: true });
		});
	});

	function setExpanded(next: T[]) {
		expanded = next;
		onexpand?.(next);
	}
	function isDisabled(item: TreeViewItem<T>) {
		return tree.byValue.get(item.value)?.disabled;
	}

	function toggle(item: TreeViewItem<T>) {
		if (isDisabled(item) || !item.children?.length) return;
		setExpanded(
			expandedValues.has(item.value)
				? expanded.filter((key) => key !== item.value)
				: [...expanded, item.value]
		);
	}

	function select(item: TreeViewItem<T>) {
		if (isDisabled(item) || item.value === value) return;
		value = item.value;
		onchange?.(item.value);
	}

	function click(event: MouseEvent, item: TreeViewItem<T>) {
		const target = event.target;
		if (
			!(target instanceof Element) ||
			target.closest('.tree-row')?.parentElement !== event.currentTarget
		)
			return;
		elements.get(item.value)?.focus({ preventScroll: true });
		if (target.closest('.disclosure')) toggle(item);
		else select(item);
	}

	function activate(event: MouseEvent, item: TreeViewItem<T>) {
		const target = event.target;
		if (
			!isDisabled(item) &&
			target instanceof Element &&
			!target.closest('.disclosure') &&
			target.closest('.tree-row')?.parentElement === event.currentTarget
		)
			onactivate?.(item);
	}

	function findByName(event: KeyboardEvent, index: number) {
		const normalize = (text: string) =>
			text.toLocaleLowerCase(i18n.locale).normalize('NFD').replace(/\p{M}/gu, '');
		const key = normalize(event.key);
		if (!key) return;
		search = event.timeStamp - lastKeyTime > 500 ? key : search + key;
		lastKeyTime = event.timeStamp;
		const cycle = [...search].every((letter) => letter === key);
		const prefix = cycle ? key : search;
		const start = cycle ? index + 1 : index;
		return [...tree.visible.slice(start), ...tree.visible.slice(0, start)].find(({ item }) =>
			normalize(item.label).startsWith(prefix)
		);
	}

	function keydown(event: KeyboardEvent, item: TreeViewItem<T>) {
		if (event.target !== event.currentTarget || event.isComposing || event.defaultPrevented) return;
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		if ([...event.key].length !== 1 || event.key === ' ' || event.key === '*') search = '';
		const node = tree.byValue.get(item.value);
		if (!node) return;
		const index = tree.visible.indexOf(node);
		const rtl = getComputedStyle(root).direction === 'rtl';
		let next: Node | undefined;
		if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
			if (expandedValues.has(item.value))
				next = tree.visible[index + 1]?.parent === node ? tree.visible[index + 1] : undefined;
			else toggle(item);
		} else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
			if (expandedValues.has(item.value) && item.children?.length && !node.disabled) toggle(item);
			else next = node.parent;
		} else if (event.key === 'ArrowDown') next = tree.visible[index + 1];
		else if (event.key === 'ArrowUp') next = tree.visible[index - 1];
		else if (event.key === 'Home') next = tree.visible[0];
		else if (event.key === 'End') next = tree.visible.at(-1);
		else if (event.key === 'Enter' || event.key === ' ') {
			select(item);
			if (!node.disabled && event.key === 'Enter' && !event.repeat) onactivate?.(item);
		} else if (event.key === '*') {
			const siblings = node.parent?.item.children ?? items;
			const branches = siblings.filter(
				(sibling) =>
					!isDisabled(sibling) && sibling.children?.length && !expandedValues.has(sibling.value)
			);
			if (branches.length) setExpanded([...expanded, ...branches.map((branch) => branch.value)]);
		} else if ([...event.key].length === 1) next = findByName(event, index);
		else return;
		event.preventDefault();
		if (next) {
			const element = elements.get(next.item.value);
			element?.focus({ preventScroll: true });
			element?.firstElementChild?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		}
	}
</script>

<ul
	class="sl-tree-view {klass}"
	bind:this={root}
	role="tree"
	aria-label={label ?? i18n.text('Tree view')}
	tabindex={tabStop ? undefined : 0}
>
	{@render nodes(items, 0)}
</ul>

{#snippet nodes(items: readonly TreeViewItem<T>[], depth: number)}
	{#each items as item (item.value)}
		{@const branch = !!item.children?.length}
		{@const isOpen = branch && expandedValues.has(item.value)}
		{@const selected = value === item.value}
		<li
			class="tree-item"
			role="treeitem"
			aria-label={item.label}
			aria-selected={selected}
			aria-expanded={branch ? isOpen : undefined}
			aria-disabled={isDisabled(item) || undefined}
			tabindex={tabStop?.item.value === item.value ? 0 : -1}
			use:register={item.value}
			onfocus={() => (activeValue = item.value)}
			onclick={(event) => click(event, item)}
			ondblclick={(event) => activate(event, item)}
			onkeydown={(event) => keydown(event, item)}
		>
			<div class="tree-row" style:--depth={depth}>
				<span class="disclosure" aria-hidden="true">
					{#if branch}<AngleRight />{/if}
				</span>
				<span class="item-label">
					{#if renderItem}
						{@render renderItem({ item, expanded: isOpen, selected })}
					{:else}
						{item.label}
					{/if}
				</span>
			</div>
			{#if item.children && isOpen}
				<ul role="group">{@render nodes(item.children, depth + 1)}</ul>
			{/if}
		</li>
	{/each}
{/snippet}

<style lang="sass">
.sl-tree-view, ul[role="group"]
	list-style: none
	margin: 0
	padding: 0

.sl-tree-view
	--_indent: var(--tree-view-indent, .875rem)
	min-inline-size: 0
	color: var(--text-color)

.tree-item:focus-visible
	outline: none

	> .tree-row
		outline: var(--sl-focus-ring, 2px solid var(--accent))
		outline-offset: -2px

.tree-row
	display: grid
	grid-template-columns: auto minmax(0, 1fr)
	align-items: center
	gap: .375rem
	box-sizing: border-box
	min-block-size: var(--sl-control-height, 2rem)
	padding-inline-start: min(calc(var(--depth) * var(--_indent) + .25rem), 50%)
	padding-inline-end: .625rem
	border-radius: var(--border-radius, 8px)
	font-size: .9375rem
	cursor: pointer

	&:hover
		background-color: color-mix(in srgb, currentColor 5%, transparent)

	@media (pointer: coarse)
		min-block-size: var(--sl-touch-target, 2.75rem)
		touch-action: manipulation

	@media (prefers-reduced-motion: no-preference)
		transition: background-color var(--sl-duration, 150ms) var(--sl-ease, ease-out)

.item-label
	padding-block: .375rem
	overflow-wrap: anywhere

.tree-item[aria-selected="true"] > .tree-row
	background-color: var(--tree-view-selection-background, var(--accent-soft))
	font-weight: 600

.tree-item:not([aria-disabled="true"]) > .tree-row:active
	background-color: var(--sl-pressed)

.tree-item[aria-disabled="true"] > .tree-row
	color: var(--hint-color)
	cursor: default

.disclosure
	display: grid
	place-items: center
	inline-size: 1.5rem
	align-self: stretch
	color: var(--hint-color)
	pointer-events: none

	@media (pointer: coarse)
		inline-size: var(--sl-touch-target, 2.75rem)

	> :global(svg)
		inline-size: .875rem
		fill: currentColor
		scale: var(--_chevron-direction, 1) 1

		@media (prefers-reduced-motion: no-preference)
			transition: rotate var(--sl-duration, 150ms) var(--sl-ease, ease-out)

.sl-tree-view:dir(rtl)
	--_chevron-direction: -1

.tree-item[aria-expanded]:not([aria-disabled="true"]) > .tree-row > .disclosure
	pointer-events: auto

.tree-item[aria-expanded="true"] > .tree-row > .disclosure > :global(svg)
	rotate: calc(90deg * var(--_chevron-direction, 1))

@media (forced-colors: active)
	.tree-item[aria-selected="true"] > .tree-row
		forced-color-adjust: none
		background-color: Highlight
		color: HighlightText

		> .disclosure
			color: inherit

	.tree-item:focus-visible > .tree-row
		outline-color: CanvasText

	.tree-item[aria-selected="true"]:focus-visible > .tree-row
		outline-color: HighlightText

	.tree-item[aria-disabled="true"] > .tree-row
		color: GrayText
</style>

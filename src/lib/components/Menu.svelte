<script lang="ts">
	import { getLocale } from '../internal/locale.ts';
	import { recentGroup } from '../internal/menu-items.ts';
	import MenuPanel from '../internal/MenuPanel.svelte';
	import type { MenuProps } from '../internal/menu-props.ts';
	import Button from './Button.svelte';

	const i18n = getLocale();
	let {
		items = [],
		disabled = false,
		placement = 'below',
		minWidth = 150,
		editable = false,
		debounce = 0,
		cacheSize = 0,
		cacheTTL = Infinity,
		loading = false,
		virtual = false,
		additionalItems = [],
		recentItems = [],
		menuButton,
		menu_button,
		menuButtonContent,
		menuItem,
		menu_item,
		...props
	}: MenuProps = $props();
	const trigger = $derived(menuButton ?? menu_button);
</script>

<MenuPanel
	{...props}
	{items}
	{disabled}
	{placement}
	{minWidth}
	{editable}
	{debounce}
	{cacheSize}
	{cacheTTL}
	{loading}
	{virtual}
	{additionalItems}
	recent={recentGroup(recentItems)}
	menuItem={menuItem ?? menu_item}
>
	{#snippet menuButton(state)}
		{#if trigger}
			{@render trigger(state)}
		{:else}
			<Button
				variant="secondary"
				class="owner"
				type="button"
				{disabled}
				onclick={state.toggle}
				aria-haspopup={props.selectedItems !== undefined || props.searchLabel || editable
					? 'listbox'
					: 'menu'}
				aria-expanded={state.isOpen}
				aria-controls={state.isOpen ? state.popupId : undefined}
			>
				{#if menuButtonContent}{@render menuButtonContent()}{:else}{i18n.text('Menu')}{/if}
			</Button>
		{/if}
	{/snippet}
</MenuPanel>

import type { Snippet } from 'svelte';
import type { MenuItem } from '../types.ts';

export type LoadOptions = (query: string, signal: AbortSignal) => Promise<MenuItem[]>;
export type SearchEvent = Event & { currentTarget: HTMLInputElement };
type SearchInputEvents = {
	oninput: (event: SearchEvent) => void;
	oncompositionstart: (event: SearchEvent) => void;
	oncompositionend: (event: SearchEvent) => void;
	onblur: () => void;
};
type MenuButton = Snippet<
	[
		{
			open: () => void;
			close: () => void;
			toggle: () => void;
			isOpen: boolean;
			popupId: string;
			activeOptionId: string | undefined;
			updateQuery: (value: string) => void;
			searchInputEvents: SearchInputEvents;
			onInputKeydown: (event: KeyboardEvent) => void;
		}
	]
>;
type MenuItemRenderer = Snippet<[{ select: () => void; item: MenuItem }]>;

export interface MenuProps {
	align?: 'left' | 'right';
	items?: Array<MenuItem>;
	disabled?: boolean;
	/** `below` opens under the trigger; `cover` overlays it and matches its width. */
	placement?: 'below' | 'cover';
	/** Minimum menu width; defaults to the trigger width or 150 px, whichever is larger. */
	minWidth?: number;
	searchLabel?: string;
	/** A text input in menuButton supplies the filter and retains focus. */
	editable?: boolean;
	loadOptions?: LoadOptions;
	/** Delay in milliseconds before requesting a non-empty search. */
	debounce?: number;
	/** Maximum number of successful searches retained per menu. Defaults to zero. */
	cacheSize?: number;
	/** Lifetime in milliseconds from a successful load. Omit for no expiry. Zero disables reuse. */
	cacheTTL?: number;
	/** Changing this key discards cached results and reloads an open menu. */
	cacheKey?: string | number;
	loading?: boolean;
	virtual?: boolean | 'auto';
	additionalItems?: MenuItem[];
	/** Recently chosen items to show before suggestions when the query is empty. */
	recentItems?: MenuItem[];
	oncreate?: (label: string) => MenuItem | undefined;
	selectedItem?: MenuItem;
	/** Displays a multi-select listbox and keeps it open while items are toggled. */
	selectedItems?: MenuItem[];
	menuButton?: MenuButton;
	/** @deprecated Use menuButton. */
	menu_button?: MenuButton;
	menuButtonContent?: Snippet;
	menuItem?: MenuItemRenderer;
	/** @deprecated Use menuItem. */
	menu_item?: MenuItemRenderer;
	/** Overrides the contents of an option while retaining its keyboard behavior. */
	itemContent?: Snippet<[MenuItem]>;
	onselect?: (item: MenuItem) => void;
}

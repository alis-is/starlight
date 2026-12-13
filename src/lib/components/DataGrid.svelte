<script lang="ts" module>
	export type DataGridVirtualOptions = {
		/** Minimum body row height in pixels. Rows grow with the text scale when needed. */
		rowHeight: number;
		/** Maximum grid height, including the header, in pixels. */
		height: number;
		/** Extra rows rendered on either side of the viewport. Defaults to 4. */
		overscan?: number;
	};

	export type DataGridEditOptions<T> = {
		/** Convert the text draft before validation and commit. Defaults to the draft string. */
		parse?: (draft: string, row: T) => unknown;
		/** Return a message to keep the editor open with an error. */
		validate?: (value: unknown, row: T) => true | string;
	};

	export type DataGridCellEdit<T> = {
		row: T;
		column: DataGridColumn<T>;
		value: unknown;
		previousValue: unknown;
	};

	export type DataGridColumn<T> = {
		/** Key into the row object; also the default sort/filter accessor. */
		key: keyof T & string;
		label?: string;
		hidden?: boolean;
		sortable?: boolean;
		filterable?: boolean;
		width?: string;
		/** Override the grid's column resizing setting. */
		resizable?: boolean;
		/** Allow the user to hide this column when column visibility is enabled. Defaults to true. */
		hideable?: boolean;
		/** Enable an inline text editor with an optional parser and validator. */
		editable?: boolean | DataGridEditOptions<T>;
		align?: 'left' | 'center' | 'right';
		/** Derive the displayed/sorted/filtered value from the row. */
		value?: (row: T) => unknown;
		/** Custom sort comparator (overrides `value`). */
		sort?: (a: T, b: T) => number;
	};
</script>

<script lang="ts" generics="T">
	import { tick, type Snippet } from 'svelte';
	import ColumnResizeHandle from '../internal/ColumnResizeHandle.svelte';
	import GridCheckBox from '../internal/GridCheckBox.svelte';
	import GridColumnControls from '../internal/GridColumnControls.svelte';
	import { getLocale } from '../internal/locale.ts';
	import { readGridPreferences, writeGridPreferences } from '../internal/grid-preferences.ts';
	import { rowMotion, withExits } from '../internal/with-exits.svelte.ts';
	import '../internal/row-motion.css';

	type SortState = { key: string; direction: 'asc' | 'desc' };
	type SelectMode = 'none' | 'single' | 'multiple';

	interface Props {
		data: T[];
		columns?: DataGridColumn<T>[];
		/** Free-text filter applied across `filterable` columns (or all, if none flagged). */
		filter?: string;
		filterFn?: (row: T, filter: string) => boolean;
		sort?: SortState | null;
		selectMode?: SelectMode;
		/** Bound set of selected rows. */
		selected?: T[];
		rowKey?: (row: T) => unknown;
		virtual?: DataGridVirtualOptions;
		/** Enable dragging or keyboard resizing for data columns. */
		resizable?: boolean;
		/** Show controls to hide and show data columns. */
		columnVisibility?: boolean;
		/** Show controls to change the order of data columns. */
		columnReordering?: boolean;
		/** Store user column visibility, order, and widths in localStorage under this key. */
		preferencesKey?: string;
		/** Apply an accepted cell edit to the source data. */
		oncelledit?: (edit: DataGridCellEdit<T>) => void;
		/** Pin the first visible data column and its selection checkbox, if present. */
		stickyFirstColumn?: boolean;
		/** Enable Page Up/Down navigation and Ctrl/Command+A for multiple selection. */
		keyboardShortcuts?: boolean;
		onrowclick?: (row: T) => void;
		/** Custom cell body per column key. */
		cell?: Snippet<[{ row: T; column: DataGridColumn<T> }]>;
		/** Actions shown beside the selection count when rows are selected. */
		selectionToolbar?: Snippet<[{ selected: T[]; clearSelection: () => void }]>;
		empty?: Snippet;
		class?: string;
	}

	let {
		data,
		columns,
		filter = '',
		filterFn,
		sort = $bindable(null),
		selectMode = 'none',
		selected = $bindable([]),
		// Default key is proxy-safe: objects put into the reactive `selected` array
		// become Svelte proxies, so raw-vs-proxy identity (`===`) never matches.
		// Serialising object rows yields a stable key on both sides. Pass an
		// explicit `rowKey` (e.g. a row id) for large grids or duplicate rows.
		rowKey = (row: T) =>
			row && typeof row === 'object' ? JSON.stringify($state.snapshot(row)) : row,
		virtual,
		resizable = false,
		columnVisibility = false,
		columnReordering = false,
		preferencesKey,
		oncelledit,
		stickyFirstColumn = false,
		keyboardShortcuts = false,
		onrowclick,
		cell,
		selectionToolbar,
		empty,
		class: klass = ''
	}: Props = $props();
	const i18n = getLocale();
	const editorErrorId = $props.id();
	const preventScroll = { preventScroll: true };

	const selectable = $derived(selectMode !== 'none');

	// Infer columns from the first row when none are given.
	const availableColumns = $derived<DataGridColumn<T>[]>(
		columns?.filter((c) => !c.hidden) ??
			Object.keys((data[0] ?? {}) as object).map((key) => ({
				key: key as keyof T & string,
				sortable: true,
				filterable: true
			}))
	);
	let order = $state.raw<string[]>([]);
	let hidden = $state.raw<string[]>([]);
	const orderedColumns = $derived.by(() => {
		if (!columnReordering || !order.length) return availableColumns;
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- The lookup is local to this derivation.
		const byKey = new Map<string, DataGridColumn<T>>(
			availableColumns.map((column) => [column.key, column])
		);
		const ordered: DataGridColumn<T>[] = [];
		for (const key of order) {
			const column = byKey.get(key);
			if (column) ordered.push(column);
			byKey.delete(key);
		}
		return [...ordered, ...byKey.values()];
	});
	const cols = $derived.by(() => {
		if (!columnVisibility || !hidden.length) return orderedColumns;
		const hiddenKeys = new Set(hidden);
		const visible = orderedColumns.filter(
			(column) => column.hideable === false || !hiddenKeys.has(column.key)
		);
		return visible.length ? visible : orderedColumns.slice(0, 1);
	});
	const columnControls = $derived.by(() => {
		if (!columnVisibility && !columnReordering) return [];
		const visible = new Set(cols.map((column) => column.key));
		return orderedColumns.map((column) => ({
			key: column.key,
			label: columnLabel(column),
			visible: visible.has(column.key),
			hideable: column.hideable !== false && (!visible.has(column.key) || visible.size > 1)
		}));
	});

	function cellValue(row: T, column: DataGridColumn<T>): unknown {
		return column.value ? column.value(row) : (row as Record<string, unknown>)[column.key];
	}

	function columnLabel(column: DataGridColumn<T>) {
		return column.label ?? column.key;
	}

	const filtering = $derived(filter.trim() !== '');
	const filtered = $derived.by(() => {
		if (!filtering) return data;
		const match = filterFn;
		if (match) return data.filter((row) => match(row, filter));

		const needle = filter.toLowerCase();
		const searchable = availableColumns.filter((column) => column.filterable);
		const searchColumns = searchable.length ? searchable : availableColumns;
		return data.filter((row) =>
			searchColumns.some((column) => {
				const value = cellValue(row, column);
				return value != null && String(value).toLowerCase().includes(needle);
			})
		);
	});

	function compare(a: T, b: T, column: DataGridColumn<T>): number {
		if (column.sort) return column.sort(a, b);
		const av = cellValue(a, column);
		const bv = cellValue(b, column);
		if (av == null) return bv == null ? 0 : 1;
		if (bv == null) return -1;
		return av > bv ? 1 : av < bv ? -1 : 0;
	}

	const rows = $derived.by(() => {
		if (!sort) return filtered;
		const column = availableColumns.find((c) => c.key === sort!.key);
		if (!column) return filtered;
		const dir = sort.direction === 'asc' ? 1 : -1;
		return filtered.toSorted((a, b) => compare(a, b, column) * dir);
	});

	const columnCount = $derived(cols.length + Number(selectable));
	const headerCount = $derived(Number(columnCount > 0));
	const viewportHeight = $derived(virtual?.height ?? 0);
	let minimumRowHeight = $state(0);
	const rowHeight = $derived.by(() => {
		if (!Number.isFinite(viewportHeight) || viewportHeight <= 0) return 0;
		const requested = virtual?.rowHeight ?? 0;
		const configured = Number.isFinite(requested) ? Math.round(requested) : 0;
		return configured > 0 ? Math.max(configured, minimumRowHeight) : 0;
	});
	let firstVisible = $state(0);
	let retainedRow = $state.raw<{ key: unknown; index: number }>();
	const retainedIndex = $derived.by(() => {
		if (!rowHeight || !retainedRow) return -1;
		const { key, index } = retainedRow;
		return index < rows.length && Object.is(rowKey(rows[index]), key)
			? index
			: rows.findIndex((row) => Object.is(rowKey(row), key));
	});

	const rowIndexes = $derived.by(() => {
		if (!rowHeight) return null;
		const viewportRows = Math.ceil(viewportHeight / rowHeight) + 1;
		const extra = virtual?.overscan ?? 4;
		const overscan = Number.isFinite(extra) ? Math.max(0, Math.floor(extra)) : 4;
		const first = Math.min(firstVisible, Math.max(0, rows.length - viewportRows));
		const start = Math.max(0, first - overscan);
		const end = Math.min(rows.length, first + viewportRows + overscan);
		const indexes = Array.from({ length: end - start }, (_, i) => start + i);
		// Keep the roving tab stop mounted even when the user scrolls past it.
		if (retainedIndex >= 0 && retainedIndex < start) indexes.unshift(retainedIndex);
		if (retainedIndex >= end) indexes.push(retainedIndex);
		return indexes;
	});
	let grid: HTMLDivElement;
	let toolbar = $state<HTMLDivElement>();
	let tabStop: HTMLElement | null = null;
	let bulkSelection = $state(false);

	let stickyResizeLimit = $state<number>();
	let pinnedFits = $state(true);
	const animateSelection = $derived(!rowHeight && data.length <= 80);
	const rowMotionLimit = 16;

	let editing = $state.raw<{
		cell: HTMLElement;
		row: unknown;
		column: string;
		previousValue: unknown;
		draft: string;
	}>();
	let editError = $state('');
	let commitOnBlur: (() => void) | undefined;

	function gridCell(target: EventTarget | null | undefined) {
		if (!(target instanceof HTMLElement)) return null;
		const cell = target.closest<HTMLElement>('[role="gridcell"], [role="columnheader"]');
		const row = cell?.parentElement;
		return row && row.parentElement === grid && !row.inert ? cell : null;
	}

	function cellTarget(cell: Element | null | undefined) {
		if (!(cell instanceof HTMLElement)) return null;
		if (cell === editing?.cell) {
			const editor = cell.querySelector<HTMLElement>(':scope > [data-grid-editor]');
			if (editor) return editor;
		}
		// Native controls keep their normal focus and activation behavior.
		return cell.matches('.select-cell, .header-cell.sortable')
			? (cell.querySelector<HTMLElement>('[data-grid-control]:enabled') ?? cell)
			: cell;
	}

	function focusCell(cell: Element | null | undefined) {
		cellTarget(cell)?.focus(preventScroll);
		cell?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	}

	function rowIndex(row: Element | null | undefined) {
		return Number(row?.getAttribute('aria-rowindex') ?? undefined) - headerCount - 1;
	}

	function rowViewportHeight() {
		const header = headerCount ? (grid.firstElementChild as HTMLElement).offsetHeight : 0;
		return grid.clientHeight - header;
	}

	function nextRow(
		start: Element | null,
		direction: 'nextElementSibling' | 'previousElementSibling'
	) {
		for (let row = start; row; row = row[direction]) {
			if (row.firstElementChild && !row.hasAttribute('inert')) return row;
		}
		return null;
	}

	function setTabStop(target: HTMLElement | null) {
		if (tabStop === target) return;
		if (tabStop) tabStop.tabIndex = -1;
		if (target) target.tabIndex = 0;
		tabStop = target;
		const index = rowHeight ? rowIndex(gridCell(target)?.parentElement) : -1;
		retainedRow =
			index >= 0 && index < rows.length ? { key: rowKey(rows[index]), index } : undefined;
	}

	function rememberCell(event: FocusEvent) {
		const cell = gridCell(event.target);
		if (cell) setTabStop(cellTarget(cell));
	}

	function startEdit(event: MouseEvent | KeyboardEvent, row: T, column: DataGridColumn<T>) {
		const cell = event.currentTarget as HTMLElement;
		if (
			event.defaultPrevented ||
			cell === editing?.cell ||
			event.altKey ||
			event.ctrlKey ||
			event.metaKey ||
			event.shiftKey
		)
			return;
		if (
			event instanceof KeyboardEvent
				? event.target !== cell || (event.key !== 'Enter' && event.key !== 'F2')
				: event.target instanceof Element &&
					event.target.closest('a, button, input, select, textarea, [contenteditable="true"]')
		)
			return;
		event.preventDefault();
		if (editing) closeEditor(false);
		const previousValue = cellValue(row, column);
		editing = {
			cell,
			row: rowKey(row),
			column: column.key,
			previousValue,
			draft: previousValue == null ? '' : String(previousValue)
		};
	}

	function focusEditor(input: HTMLInputElement) {
		input.focus(preventScroll);
		input.select();
	}

	function closeEditor(restoreFocus: boolean) {
		const origin = editing?.cell;
		editing = undefined;
		editError = '';
		commitOnBlur = undefined;
		if (!origin) return;
		if (restoreFocus) origin.focus(preventScroll);
		// A pointer may have already focused a different grid cell.
		if (restoreFocus || origin.contains(tabStop)) setTabStop(origin);
	}

	function editorKeydown(event: KeyboardEvent, row: T, column: DataGridColumn<T>) {
		if (!editing || event.isComposing || event.defaultPrevented) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			closeEditor(true);
			return;
		}
		if (event.key !== 'Enter' && event.key !== 'Tab') return;
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		const tab = event.key === 'Tab';
		const draft = (event.currentTarget as HTMLInputElement).value;
		const { previousValue } = editing;
		const options = typeof column.editable === 'object' ? column.editable : undefined;
		let value: unknown;
		try {
			value = options?.parse ? options.parse(draft, row) : draft;
			const validation = options?.validate?.(value, row);
			editError = typeof validation === 'string' ? validation || invalidEditMessage() : '';
		} catch (error) {
			editError = (error instanceof Error && error.message) || invalidEditMessage();
		}
		if (!tab || editError) event.preventDefault();
		if (editError) return;
		const commit = () => {
			closeEditor(!tab);
			if (!Object.is(value, previousValue)) oncelledit?.({ row, column, value, previousValue });
		};
		// Let the browser resolve the next tab stop before removing the focused editor.
		if (tab) commitOnBlur = commit;
		else commit();
	}

	function invalidEditMessage() {
		return i18n.text('Enter a valid value.');
	}

	function editorBlur(event: FocusEvent) {
		if ((event.currentTarget as HTMLInputElement).parentElement !== editing?.cell) return;
		if (commitOnBlur) commitOnBlur();
		else closeEditor(false);
	}

	$effect.pre(() => {
		if (!editing) return;
		const { column: key, row: editedRow } = editing;
		if (
			!oncelledit ||
			!cols.some((column) => column.key === key && column.editable) ||
			!rows.some((row) => Object.is(rowKey(row), editedRow))
		) {
			closeEditor(false);
		}
	});

	function updateWindow() {
		firstVisible = Math.max(0, Math.floor(grid.scrollTop / rowHeight));
	}

	function measureRowSize(probe: HTMLElement) {
		const observer = new ResizeObserver(([entry]) => {
			minimumRowHeight = Math.ceil(entry.contentRect.height);
		});
		observer.observe(probe);
		return { destroy: () => observer.disconnect() };
	}

	const shown = withExits(
		() => {
			if (rowIndexes) return rowIndexes.map((index) => rows[index]);
			// A parent can splice its array in place. Snapshot only animated grids.
			return data.length <= rowMotionLimit ? rows.slice() : rows;
		},
		(row) => rowKey(row),
		(count) => !rowHeight && count <= rowMotionLimit && data.length <= rowMotionLimit
	);
	const placeholder = withExits(
		() => (rows.length ? [] : [true]),
		() => true,
		() => !rowHeight
	);
	// Containment disables subgrid. Percentage tracks, an empty selection
	// header or different minimum cell widths need shared column sizing.
	function independentColumn(column: DataGridColumn<T>) {
		if (column.editable) return false;
		const width = column.width ?? '1fr';
		if (/^\d+(?:\.\d+)?(?:px|rem)$/.test(width)) return true;
		return !column.sortable && !(column.resizable ?? resizable) && /^[1-9]\d*fr$/.test(width);
	}
	const deferRows = $derived(
		!rowHeight &&
			rows.length >= 100 &&
			!cell &&
			!stickyFirstColumn &&
			selectMode !== 'single' &&
			cols.every(independentColumn)
	);

	let previousRowHeight = 0;
	$effect(() => {
		if (previousRowHeight && rowHeight && previousRowHeight !== rowHeight)
			grid.scrollTop *= rowHeight / previousRowHeight;
		previousRowHeight = rowHeight;
		if (rowHeight) updateWindow();
	});

	function revealRow(index: number) {
		const top = index * rowHeight;
		grid.scrollTop = Math.min(top, Math.max(grid.scrollTop, top + rowHeight - rowViewportHeight()));
		updateWindow();
	}

	$effect(() => {
		if (!stickyFirstColumn || !cols.length) return;
		const header = grid.firstElementChild!;
		const selection = selectable ? (header.firstElementChild as HTMLElement) : null;
		const first = (selection?.nextElementSibling ?? header.firstElementChild) as HTMLElement;

		function measurePinnedColumns() {
			const selectionWidth = selection?.offsetWidth ?? 0;
			const pinnedWidth = selectionWidth + first.offsetWidth;
			const availableWidth = grid.clientWidth - 64;
			grid.style.setProperty('--sl-grid-selection-width', `${selectionWidth}px`);
			grid.style.setProperty('--sl-grid-pinned-width', `${pinnedWidth}px`);
			pinnedFits = pinnedWidth <= availableWidth;
			stickyResizeLimit = Math.max(64, availableWidth - selectionWidth);
		}

		measurePinnedColumns();
		const observer = new ResizeObserver(measurePinnedColumns);
		observer.observe(grid);
		observer.observe(first);
		if (selection) observer.observe(selection);
		return () => observer.disconnect();
	});

	async function focusVirtualCell(index: number, column: number) {
		const focused = grid.ownerDocument.activeElement;
		revealRow(index);
		await tick();
		if (!grid?.isConnected || grid.ownerDocument.activeElement !== focused) return;
		const row = grid.querySelector(`:scope > .body[aria-rowindex="${index + headerCount + 1}"]`);
		focusCell(row?.children[column] ?? row?.lastElementChild);
	}

	$effect.pre(() => {
		const rowCount = rows.length;
		const colCount = columnCount;
		const focusedRowIndex = retainedIndex;
		const focused = grid?.ownerDocument.activeElement;
		const focusedCell = gridCell(focused);
		const previousIndex = rowHeight ? rowIndex(focusedCell?.parentElement) : -1;

		void tick().then(() => {
			if (!grid?.isConnected) return;
			const firstCell =
				colCount > 0 || rowCount === 0
					? nextRow(grid.firstElementChild, 'nextElementSibling')?.firstElementChild
					: null;
			setTabStop(cellTarget(gridCell(tabStop) ?? firstCell));

			// A browser can drop focus when a keyed row moves or is removed.
			const active = grid.ownerDocument.activeElement;
			if (
				focusedCell &&
				(active === grid.ownerDocument.body || (active === focused && !gridCell(focused)))
			) {
				const restore = gridCell(focused) && focused instanceof HTMLElement ? focused : tabStop;
				restore?.focus(preventScroll);
			}
			if (
				rowHeight &&
				focusedRowIndex >= 0 &&
				!Number.isNaN(previousIndex) &&
				focusedRowIndex !== previousIndex &&
				grid.ownerDocument.activeElement === focused &&
				gridCell(focused)
			) {
				revealRow(focusedRowIndex);
			}
		});
	});

	function navigate(event: KeyboardEvent) {
		const cell = gridCell(event.target);
		if (
			!cell ||
			event.target !== cellTarget(cell) ||
			event.defaultPrevented ||
			cell === editing?.cell
		)
			return;

		const row = cell.parentElement!;
		const key = event.key;
		const boundary = event.ctrlKey || event.metaKey;
		if (
			keyboardShortcuts &&
			boundary &&
			!event.altKey &&
			!event.shiftKey &&
			key.toLowerCase() === 'a' &&
			selectMode === 'multiple' &&
			data.length
		) {
			event.preventDefault();
			if (!allSelected) replaceSelection([...data]);
			return;
		}
		if (event.altKey || (boundary && key !== 'Home' && key !== 'End')) return;

		let destination: Element | null | undefined;
		switch (key) {
			case 'F2': {
				const handle = cell.querySelector<HTMLElement>(':scope > [role="separator"]');
				if (handle) {
					event.preventDefault();
					handle.focus(preventScroll);
				}
				return;
			}
			case 'ArrowLeft':
			case 'ArrowRight': {
				const rtl = getComputedStyle(grid).direction === 'rtl';
				destination =
					(key === 'ArrowRight') !== rtl ? cell.nextElementSibling : cell.previousElementSibling;
				break;
			}
			case 'ArrowUp':
			case 'ArrowDown':
			case 'PageUp':
			case 'PageDown': {
				const page = key.startsWith('Page');
				if (page && !keyboardShortcuts) return;
				const down = key.endsWith('Down');
				const viewport = page ? rowViewportHeight() : 0;
				const column = [...row.children].indexOf(cell);
				if (rowHeight && rows.length) {
					const index = rowIndex(row);
					const step = page ? Math.max(1, Math.floor(viewport / rowHeight)) : 1;
					const next = Math.max(-1, Math.min(rows.length - 1, index + (down ? step : -step)));
					if (next >= 0) {
						event.preventDefault();
						if (next !== index) void focusVirtualCell(next, column);
						return;
					}
					destination = grid.firstElementChild?.children[column];
					break;
				}
				const direction = down ? 'nextElementSibling' : 'previousElementSibling';
				let adjacent = nextRow(row[direction], direction);
				if (page && adjacent) {
					const start = row.getBoundingClientRect().top;
					for (
						let next = nextRow(adjacent[direction], direction);
						next;
						next = nextRow(next[direction], direction)
					) {
						if (Math.abs(next.getBoundingClientRect().top - start) > viewport) break;
						adjacent = next;
					}
				}
				destination = adjacent?.children[column] ?? adjacent?.lastElementChild;
				break;
			}
			case 'Home':
				if (boundary && rowHeight) {
					grid.scrollTop = 0;
					updateWindow();
				}
				destination = (boundary ? nextRow(grid.firstElementChild, 'nextElementSibling') : row)
					?.firstElementChild;
				break;
			case 'End':
				if (boundary && rowHeight && rows.length) {
					event.preventDefault();
					void focusVirtualCell(rows.length - 1, row.children.length - 1);
					return;
				}
				destination = (boundary ? nextRow(grid.lastElementChild, 'previousElementSibling') : row)
					?.lastElementChild;
				break;
			case 'Enter':
			case ' ': {
				if (
					selectable &&
					row.classList.contains('body') &&
					key === ' ' &&
					(event.shiftKey || (!onrowclick && event.target === cell))
				) {
					event.preventDefault();
					cellTarget(row.firstElementChild)?.click();
				} else if (event.target === cell && onrowclick && row.classList.contains('body')) {
					event.preventDefault();
					cell.click();
				} else if (key === 'Enter' && event.target instanceof HTMLInputElement) {
					event.preventDefault();
					event.target.click();
				}
				return;
			}
			default:
				return;
		}
		event.preventDefault();
		if (destination !== cell) focusCell(destination);
	}

	function clearSelection() {
		replaceSelection([]);
	}

	$effect.pre(() => {
		if (selectable && selectionToolbar && selected.length > 0) return;
		if (toolbar?.contains(toolbar.ownerDocument.activeElement)) tabStop?.focus(preventScroll);
	});

	async function toggleSort(column: DataGridColumn<T>) {
		if (!column.sortable) return;
		const previous = rows;
		sort = {
			key: column.key,
			direction: sort?.key === column.key && sort.direction === 'asc' ? 'desc' : 'asc'
		};

		// A short shift signals direction without crossing other rows or
		// measuring layout. Leave large sorts and live data updates instant.
		if (rowHeight || previous.length > 80) return;
		const positions = new Map(previous.map((row, i) => [row, i]));
		await tick();
		grid?.querySelectorAll<HTMLElement>(':scope > .body:not([inert])').forEach((el, i) => {
			const from = positions.get(rows[i]);
			if (from === undefined || from === i) return;
			el.style.setProperty('--_shift', from > i ? '6px' : '-6px');
			el.classList.add('sorting');
		});
	}

	const selectedKeys = $derived(new Set(selected.map((row) => rowKey(row))));

	function toggleRow(row: T) {
		bulkSelection = false;
		const key = rowKey(row);
		const wasSelected = selectedKeys.has(key);
		if (selectMode === 'single') {
			selected = wasSelected ? [] : [row];
			return;
		}
		if (wasSelected) {
			const removed = new Set([key]);
			selected = selected.filter((item) => !removed.has(rowKey(item)));
		} else {
			selected = [...selected, row];
		}
	}

	// Header select-all reflects the whole dataset, not just the filtered view —
	// otherwise it ticks when every *visible* row is selected while hidden rows
	// are not. `indeterminate` covers the partial case.
	const allSelected = $derived(
		selectedKeys.size > 0 && data.length > 0 && data.every((row) => selectedKeys.has(rowKey(row)))
	);
	function replaceSelection(next: T[]) {
		bulkSelection = selected.length > 1 || next.length > 1;
		selected = next;
	}

	function toggleAll() {
		replaceSelection(allSelected ? [] : [...data]);
	}

	// Prefix arbitrary column keys so names like "constructor" cannot collide with object properties.
	let widths = $state<Record<string, number | undefined>>({});
	let loadedPreferencesKey: string | undefined;
	$effect(() => {
		const key = preferencesKey || undefined;
		if (key === loadedPreferencesKey) return;
		loadedPreferencesKey = key;
		loadPreferences(key);
	});

	function loadPreferences(key?: string) {
		({ order, hidden, widths } = readGridPreferences(key));
	}

	function savePreferences() {
		if (!preferencesKey || preferencesKey !== loadedPreferencesKey) return;
		writeGridPreferences(preferencesKey, { order, hidden, widths });
	}

	function resizeColumn(key: string, width?: number, dragging = false) {
		widths[':' + key] = width;
		if (!dragging) savePreferences();
	}

	function toggleColumn(key: string) {
		const column = columnControls.find((column) => column.key === key);
		if (!column?.hideable) return;
		hidden = column.visible ? [...hidden, key] : hidden.filter((item) => item !== key);
		savePreferences();
	}

	function moveColumn(key: string, step: number) {
		const keys: string[] = orderedColumns.map((column) => column.key);
		const index = keys.indexOf(key);
		if (index < 0 || keys[index + step] === undefined) return;
		[keys[index], keys[index + step]] = [keys[index + step], keys[index]];
		order = keys;
		savePreferences();
	}

	function resetPreferences() {
		loadPreferences();
		savePreferences();
	}

	const gridTemplate = $derived(
		[
			selectable ? 'max-content' : '',
			...cols.map((column, i) => {
				const width = (column.resizable ?? resizable) ? widths[':' + column.key] : undefined;
				if (width === undefined) return column.width ?? '1fr';
				const limit = stickyFirstColumn && i === 0 ? stickyResizeLimit : undefined;
				return `${limit === undefined ? width : Math.min(width, limit)}px`;
			})
		]
			.filter(Boolean)
			.join(' ')
	);
</script>

{#if columnControls.length}
	<GridColumnControls
		columns={columnControls}
		visibility={columnVisibility}
		reordering={columnReordering}
		ontoggle={toggleColumn}
		onmove={moveColumn}
		onreset={resetPreferences}
	/>
{/if}

<div
	bind:this={grid}
	class="sl-data-grid {klass}"
	onanimationend={(event) => {
		if (event.target instanceof HTMLElement && event.animationName.endsWith('-shift'))
			event.target.classList.remove('sorting');
	}}
	class:animate-selection={animateSelection && !bulkSelection}
	class:virtualized={rowHeight > 0}
	class:defer-rows={deferRows}
	class:sticky-first-column={stickyFirstColumn && cols.length > 0 && pinnedFits}
	style:--sl-grid-columns={gridTemplate}
	style:--sl-grid-viewport-height={rowHeight ? `${viewportHeight}px` : undefined}
	style:--sl-grid-row-height={rowHeight ? `${rowHeight}px` : undefined}
	role="grid"
	tabindex="-1"
	aria-multiselectable={selectable ? selectMode === 'multiple' : undefined}
	aria-rowcount={rowHeight ? headerCount + Math.max(1, rows.length) : undefined}
	aria-keyshortcuts={keyboardShortcuts
		? selectMode === 'multiple'
			? 'PageUp PageDown Control+A Meta+A'
			: 'PageUp PageDown'
		: undefined}
	onfocusin={rememberCell}
	onkeydown={navigate}
	onscroll={rowHeight ? updateWindow : undefined}
>
	{#if headerCount}
		<div class="grid-row header" role="row" aria-rowindex={rowHeight ? 1 : undefined}>
			{#if selectable}
				<div
					class="cell select-cell"
					role="columnheader"
					aria-label={i18n.text('Selection')}
					tabindex="-1"
				>
					{#if selectMode === 'multiple'}
						<GridCheckBox
							label={i18n.text('Select all rows')}
							checked={allSelected}
							indeterminate={selected.length > 0 && !allSelected}
							disabled={data.length === 0}
							onchange={toggleAll}
						/>
					{/if}
				</div>
			{/if}
			{#each cols as column, index (column.key)}
				{@const direction = sort?.key === column.key ? sort.direction : undefined}
				{@const canResize = column.resizable ?? resizable}
				{@const label = columnLabel(column)}
				<div
					class="cell header-cell {column.align ?? 'left'}"
					class:sortable={column.sortable}
					class:resizable={canResize}
					role="columnheader"
					aria-sort={direction && (direction === 'asc' ? 'ascending' : 'descending')}
					aria-label={canResize ? label : undefined}
					aria-keyshortcuts={canResize ? 'F2' : undefined}
					tabindex="-1"
				>
					{#if column.sortable}
						<button
							class="sort-button"
							type="button"
							data-grid-control
							aria-keyshortcuts={canResize ? 'F2' : undefined}
							tabindex="-1"
							onclick={() => toggleSort(column)}
						>
							<span class="label">{label}</span>
							<svg aria-hidden="true" viewBox="0 0 16 16" fill="none" class="sort-indicator">
								<path
									d={direction
										? 'M4.5 6.5 8 3l3.5 3.5'
										: 'M4.5 6.5 8 3l3.5 3.5M4.5 9.5 8 13l3.5-3.5'}
								/>
							</svg>
						</button>
					{:else if canResize}
						<span class="static-label">{label}</span>
					{:else}
						{label}
					{/if}
					{#if canResize}
						<ColumnResizeHandle
							{label}
							maximum={stickyFirstColumn && index === 0 ? stickyResizeLimit : undefined}
							onresize={(width, dragging) => resizeColumn(column.key, width, dragging)}
							onresizeend={savePreferences}
						/>
					{/if}
				</div>
			{/each}
		</div>
	{/if}

	{#snippet spacer(count: number)}
		{#if count > 0}
			<div class="grid-spacer" aria-hidden="true" style:block-size={`${count * rowHeight}px`}></div>
		{/if}
	{/snippet}
	<!-- The leading space must survive row eviction. Otherwise WebKit can clamp
	     scrollTop to a temporarily shorter scroll range during the keyed update. -->
	{@render spacer(rowIndexes?.[0] ?? 0)}
	{#each shown.rows as row, renderedIndex (rowKey(row))}
		{@const i = rowIndexes?.[renderedIndex] ?? renderedIndex}
		{@const key = rowKey(row)}
		{@const rowSelected = selectable && selectedKeys.has(key)}
		{#if rowIndexes && renderedIndex > 0}
			{@render spacer(i - rowIndexes[renderedIndex - 1] - 1)}
		{/if}
		<div
			class="grid-row body"
			class:even={i % 2 === 0}
			class:continued={i < rows.length - 1}
			class:selected={rowSelected}
			class:clickable={!!onrowclick}
			role="row"
			aria-selected={selectable ? rowSelected : undefined}
			aria-rowindex={rowHeight ? i + headerCount + 1 : undefined}
			{@attach rowMotion(shown, key)}
		>
			{#if selectable}
				<div class="cell select-cell" role="gridcell" tabindex="-1">
					<GridCheckBox
						label={i18n.text('Select row {row}', { row: i + 1 })}
						checked={rowSelected}
						onchange={() => toggleRow(row)}
					/>
				</div>
			{/if}
			{#each cols as column (column.key)}
				{@const editable = Boolean(oncelledit && column.editable)}
				{@const activeEdit =
					editable && editing?.column === column.key && Object.is(editing.row, key)
						? editing
						: undefined}
				{@const startEditing =
					editable && !activeEdit
						? (event: MouseEvent | KeyboardEvent) => startEdit(event, row, column)
						: undefined}
				<div
					class="cell {column.align ?? 'left'}"
					class:editable
					class:editing={!!activeEdit}
					role="gridcell"
					aria-readonly={oncelledit ? !editable : undefined}
					aria-keyshortcuts={editable ? 'Enter F2' : undefined}
					tabindex="-1"
					title={editable && !activeEdit
						? i18n.text('Double-click or press Enter to edit')
						: undefined}
					onclick={onrowclick && !activeEdit ? () => onrowclick?.(row) : undefined}
					ondblclick={startEditing}
					onkeydown={startEditing}
				>
					{#if activeEdit}
						<input
							use:focusEditor
							class="cell-editor"
							data-grid-editor
							type="text"
							enterkeyhint="done"
							tabindex="-1"
							aria-label={i18n.text('Edit {column}', { column: columnLabel(column) })}
							aria-invalid={editError ? 'true' : undefined}
							aria-describedby={editError ? editorErrorId : undefined}
							value={activeEdit.draft}
							onkeydown={(event) => editorKeydown(event, row, column)}
							oninput={() => (editError = '')}
							onblur={editorBlur}
						/>
					{:else if cell}{@render cell({ row, column })}{:else}{cellValue(row, column) ?? '-'}{/if}
				</div>
			{/each}
		</div>
	{/each}

	{#if rowIndexes}
		{@render spacer(rows.length - 1 - (rowIndexes.at(-1) ?? -1))}
	{/if}

	{#if placeholder.rows.length}
		<div
			class="grid-row"
			role="row"
			aria-rowindex={rowHeight ? headerCount + 1 : undefined}
			{@attach rowMotion(placeholder, true)}
		>
			<div class="no-data" role="gridcell" aria-colspan={Math.max(1, columnCount)} tabindex="-1">
				{#if empty}
					{@render empty()}
				{:else}
					<div class="empty-state" role="status">
						<svg viewBox="0 0 64 48" width="64" height="48" fill="none" aria-hidden="true">
							<circle cx="30" cy="26" r="11" stroke="currentColor" />
							<ellipse
								cx="30"
								cy="26"
								rx="23"
								ry="7"
								transform="rotate(-24 30 26)"
								stroke="currentColor"
								opacity=".55"
							/>
							<path d="M50 3v10m-5-5h10" stroke="currentColor" stroke-linecap="round" />
							<circle cx="12" cy="10" r="1" fill="currentColor" />
							<circle cx="52" cy="37" r="1" fill="currentColor" />
						</svg>
						<p>{i18n.text(filtering ? 'No matches' : 'No data')}</p>
						{#if filtering}
							<p class="empty-description">
								{i18n.text('Try a different search or clear the filter.')}
							</p>
						{/if}
					</div>
				{/if}
			</div>
		</div>
	{/if}

	{#if rowHeight}
		<div class="row-size" aria-hidden="true" use:measureRowSize></div>
	{/if}
</div>

{#if editError}
	<p id={editorErrorId} class="edit-error" role="alert">{editError}</p>
{/if}

{#if selectable && selectionToolbar}
	{@const count = i18n.text('{count} selected', { count: selected.length })}
	<span class="selection-announcement" role="status">{count}</span>
	{#if selected.length > 0}
		<div
			bind:this={toolbar}
			class="selection-toolbar"
			role="group"
			aria-label={i18n.text('Selection actions')}
		>
			<span class="selection-count" aria-hidden="true">{count}</span>
			<div class="selection-actions">
				{@render selectionToolbar({ selected, clearSelection })}
			</div>
		</div>
	{/if}
{/if}

<style lang="sass">
.sl-data-grid
	display: grid
	grid-template-columns: var(--sl-grid-columns)
	align-content: start
	container-type: inline-size
	width: 100%
	color: var(--text-color)
	border-radius: var(--border-radius)
	overflow: auto
	scroll-padding-block-start: calc(1.5em + 2 * var(--spacing))
	--sl-grid-cell-padding: var(--data-grid-cell-padding, var(--spacing))
	--sl-grid-separator: var(--data-grid-border-color, var(--frost-border-color, #80808033))

	&.defer-rows .body
		grid-template-columns: var(--sl-grid-columns)
		content-visibility: auto
		contain-intrinsic-block-size: auto calc(1lh + 2 * var(--spacing))

	&.virtualized
		max-block-size: var(--sl-grid-viewport-height)
		overflow-anchor: none

		.body
			block-size: var(--sl-grid-row-height)
			grid-template-rows: minmax(0, 1fr)
			overflow: clip

			.cell
				// Offscreen row content must not change the shared column widths.
				contain: inline-size
				min-block-size: 0
				padding-block: 0

		.grid-spacer
			grid-column: 1 / -1

	.row-size
		position: absolute
		inset: 0 auto auto 0
		block-size: calc(1lh + .75em)
		visibility: hidden

		@media (pointer: coarse)
			min-block-size: var(--sl-touch-target)

	&:not(.animate-selection)
		--sl-grid-selection-duration: 0s

		.select-cell
			--sl-duration: 0s

	.grid-row
		display: grid
		grid-column: 1 / -1
		grid-template-columns: subgrid
		box-sizing: border-box
		min-block-size: 0

	.cell
		align-content: center
		padding: var(--sl-grid-cell-padding)
		white-space: nowrap
		overflow: hidden
		text-overflow: ellipsis

		&.center
			text-align: center
			--sort-align: center

		&.right
			text-align: right
			--sort-align: end
			font-variant-numeric: tabular-nums

	.cell:focus-visible, .sort-button:focus-visible, .no-data:focus-visible
		outline: var(--sl-focus-ring)
		outline-offset: -2px

	.cell.editable
		touch-action: manipulation

		&:not(.editing):is(:hover, :focus-visible)
			text-decoration: underline dotted var(--accent)
			text-underline-offset: .2em

	.cell.editing
		padding: 2px

	.cell-editor
		box-sizing: border-box
		display: block
		inline-size: 100%
		min-block-size: min(var(--sl-control-height, 2rem), calc(var(--sl-grid-row-height, 3rem) - 6px))
		padding-inline: max(4px, calc(var(--sl-grid-cell-padding) - 3px))
		color: inherit
		font: inherit
		text-align: inherit
		background: var(--input-background-color, var(--card-background-color, Canvas))
		border: 1px solid var(--accent)
		border-radius: max(2px, calc(var(--border-radius, .5rem) / 2))
		outline: var(--sl-focus-ring)
		outline-offset: -1px

		&[aria-invalid="true"]
			border-color: var(--error-color)
			outline-color: var(--error-color)

		@media (forced-colors: active)
			border-color: CanvasText
			outline-color: Highlight

	.header
		position: sticky
		top: 0
		z-index: 1
		font-weight: 600
		text-transform: var(--data-grid-header-text-transform, uppercase)
		border-bottom: 1px solid var(--sl-grid-separator)
		background-color: var(--data-grid-header-background-color, var(--card-background-color, Canvas))

		// Nested resize tracks need the automatic minimum of the header subgrid.
		&:has(.header-cell.resizable)
			min-block-size: auto

	.header-cell.sortable
		padding: 0

	.header-cell.resizable
		display: grid
		grid-template-columns: minmax(0, 1fr) 1.25rem
		align-content: stretch
		padding: 0

	.static-label
		align-content: center
		overflow: hidden
		text-overflow: ellipsis
		padding: var(--sl-grid-cell-padding)

	.sort-button
		display: flex
		align-items: center
		justify-content: var(--sort-align, start)
		gap: var(--spacing-f2)
		width: 100%
		height: 100%
		padding: var(--sl-grid-cell-padding)
		border: 0
		background: none
		color: inherit
		font: inherit
		text-transform: inherit
		cursor: pointer
		user-select: none

		.label
			overflow: hidden
			text-overflow: ellipsis
			white-space: nowrap

		&:hover
			background-color: color-mix(in srgb, var(--text-color) 6%, transparent)

		&:enabled:active
			background-color: var(--sl-pressed)

	.sort-indicator
		flex: none
		width: 1em
		height: 1em
		color: var(--hint-color, currentColor)
		stroke: currentColor
		stroke-width: 1.5
		stroke-linecap: round
		stroke-linejoin: round

		@media (prefers-reduced-motion: no-preference)
			transition: rotate var(--sl-duration) var(--sl-ease), color var(--sl-duration)

	[aria-sort="descending"] .sort-indicator
		rotate: 180deg

	[aria-sort] .sort-indicator
		color: var(--accent)

	.select-cell
		min-width: var(--checkbox-box-size)
		display: grid
		place-items: center

	@media (pointer: coarse)
		scroll-padding-block-start: max(var(--sl-touch-target), calc(1.5em + 2 * var(--spacing)))

		.select-cell
			padding: 0
			min-width: var(--sl-touch-target)

			:global(.checkbox-container)
				justify-content: center

		.sort-button
			min-height: var(--sl-touch-target)

		.header-cell.resizable
			grid-template-columns: minmax(0, 1fr) var(--sl-touch-target)
			min-height: var(--sl-touch-target)

	.body
		position: relative
		background-color: var(--sl-grid-row-background, transparent)

		&.continued
			border-bottom: 1px solid var(--sl-grid-separator)

		&.even
			--sl-grid-row-background: var(--data-grid-even-row-background-color, transparent)

		@media (hover: hover)
			&:hover
				--sl-grid-row-background: color-mix(in srgb, var(--text-color) 6%, transparent)

		&.selected
			--sl-grid-row-background: var(--data-grid-selected-row-background-color, var(--accent-soft))
			--selection-opacity: 1

		&.clickable .cell:not(.select-cell)
			cursor: pointer

	.body[aria-selected]::before, &.sticky-first-column .body[aria-selected] > .cell:first-child::before
		content: ""
		position: absolute
		inset-block: 0
		inset-inline-start: 0
		border-inline-start: 2px solid var(--accent)
		opacity: var(--selection-opacity, 0)
		pointer-events: none

		@media (prefers-reduced-motion: no-preference)
			transition: opacity var(--selection-duration), scale var(--selection-duration) var(--sl-ease)
			scale: 1 calc(.5 + .5 * var(--selection-opacity, 0))

		@media (forced-colors: active)
			border-color: Highlight

	@media (prefers-reduced-motion: no-preference)
		.body:global(.sorting)
			animation: shift calc(var(--sl-duration) * 1.4) ease-out
		.body
			--selection-duration: var(--sl-grid-selection-duration, var(--sl-duration))
			transition: background-color var(--selection-duration) var(--sl-ease)

	&.sticky-first-column
		.header
			z-index: 2
			--sl-grid-pinned-background: var(--data-grid-header-background-color, var(--card-background-color, Canvas))

		.grid-row > .cell
			// Tell keyboard navigation to bring scrolling cells past the pinned columns.
			scroll-margin-inline-start: var(--sl-grid-pinned-width, 0px)

		.grid-row > :is(.cell:first-child, .select-cell + .cell)
			position: sticky
			inset-inline-start: 0
			z-index: 1
			scroll-margin-inline-start: 0
			background-color: var(--sl-grid-pinned-background, var(--data-grid-sticky-background-color, var(--card-background-color, Canvas)))

		.grid-row > .select-cell + .cell
			inset-inline-start: var(--sl-grid-selection-width, 0px)

		.grid-row > :is(.cell:first-child:not(.select-cell), .select-cell + .cell)
			--sl-grid-shadow-offset: 1px
			box-shadow: var(--sl-grid-shadow-offset) 0 var(--sl-grid-separator)

			&:dir(rtl)
				--sl-grid-shadow-offset: -1px

			@media (forced-colors: active)
				border-inline-end: 1px solid CanvasText

		.body
			> :is(.cell:first-child, .select-cell + .cell)
				background-image: linear-gradient(var(--sl-grid-row-background, transparent), var(--sl-grid-row-background, transparent))

			&[aria-selected]::before
				content: none

	.no-data
		position: sticky
		inset-inline-start: 0
		grid-column: 1 / -1
		inline-size: min(100%, 100cqi)
		text-align: center

	.empty-state
		padding: calc(2 * var(--spacing, 1rem)) var(--spacing, 1rem)
		line-height: 1.5
		font-weight: 600

		svg
			display: block
			margin: 0 auto var(--spacing-f2, .5rem)
			color: var(--accent)

		p
			margin: 0
			overflow-wrap: anywhere

		.empty-description
			max-inline-size: 42ch
			margin: .25em auto 0
			color: var(--hint-color, currentColor)
			font-size: .9em
			font-weight: normal

.selection-toolbar
	display: flex
	align-items: center
	justify-content: space-between
	flex-wrap: wrap
	gap: var(--spacing-f2) var(--spacing)
	padding: var(--spacing-f2) var(--spacing)
	border-block-start: 1px solid var(--data-grid-border-color, var(--frost-border-color, #80808033))
	color: var(--text-color)

.edit-error
	margin: var(--spacing-f2, .5rem) 0 0
	color: var(--error-color, currentColor)
	font-size: .875em

.selection-announcement
	position: absolute
	inline-size: 1px
	block-size: 1px
	overflow: hidden
	clip-path: inset(50%)

.selection-count
	font-variant-numeric: tabular-nums

.selection-actions
	display: flex
	flex-wrap: wrap
	align-items: center
	gap: var(--spacing-f2)
	--button-width: auto

@keyframes shift
	from
		translate: 0 var(--_shift)
</style>

<script module lang="ts">
	export type CommandPaletteShortcut = {
		/** A KeyboardEvent key. Printable keys require Control, Meta, or Alt. */
		key: string;
		/** Match either Control or Meta. */
		mod?: boolean;
		ctrl?: boolean;
		meta?: boolean;
		alt?: boolean;
		shift?: boolean;
	};

	export type CommandPaletteCommand<T extends string | number = string> = {
		/** A value unique within the palette. */
		value: T;
		label: string;
		description?: string;
		group?: string;
		keywords?: readonly string[];
		shortcut?: CommandPaletteShortcut;
		disabled?: boolean;
	};

	const modifiers = [
		['ctrl', 'ctrlKey', 'Control', 'Ctrl'],
		['alt', 'altKey', 'Alt', 'Alt'],
		['shift', 'shiftKey', 'Shift', 'Shift'],
		['meta', 'metaKey', 'Meta', '⌘']
	] as const;

	function shortcutKeys(shortcut: CommandPaletteShortcut) {
		const key = shortcut.key === 'Space' ? ' ' : shortcut.key;
		const mods = modifiers.filter(([prop]) => shortcut[prop]).map(([prop]) => prop);
		if (
			!key ||
			([...key].length === 1 && !(shortcut.mod || shortcut.ctrl || shortcut.meta || shortcut.alt))
		)
			return;
		return {
			key,
			variants: shortcut.mod
				? [new Set([...mods, 'ctrl']), new Set([...mods, 'meta'])]
				: [new Set(mods)]
		};
	}

	function matchesShortcut(event: KeyboardEvent, shortcut: CommandPaletteShortcut) {
		const keys = shortcutKeys(shortcut);
		return (
			keys?.key.toLowerCase() === event.key.toLowerCase() &&
			keys.variants.some((variant) =>
				modifiers.every(([prop, eventKey]) => variant.has(prop) === event[eventKey])
			)
		);
	}

	function shortcutLabel(shortcut: CommandPaletteShortcut, accessible = false) {
		const keys = shortcutKeys(shortcut);
		if (!keys) return;
		const key =
			keys.key === ' ' ? 'Space' : keys.key.length === 1 ? keys.key.toUpperCase() : keys.key;
		const alternatives = keys.variants.map((variant) =>
			[
				...modifiers
					.filter(([prop]) => variant.has(prop))
					.map((modifier) => modifier[accessible ? 2 : 3]),
				key
			].join('+')
		);
		return [...new Set(alternatives)].join(accessible ? ' ' : ' / ');
	}
</script>

<script lang="ts" generics="T extends string | number">
	import { tick, type Snippet } from 'svelte';
	import Overlay from '../dialogs/Overlay.svelte';
	import { getLocale } from '../internal/locale.ts';
	import { isTopModal } from '../internal/modal-stack.ts';

	interface Props {
		commands: readonly CommandPaletteCommand<T>[];
		open?: boolean;
		label?: string;
		placeholder?: string;
		emptyMessage?: string;
		/** Set false to disable the default Control/Meta+K opener. */
		shortcut?: CommandPaletteShortcut | false;
		onselect?: (command: CommandPaletteCommand<T>) => void;
		trigger?: Snippet<[{ open: boolean; show: (event?: MouseEvent) => void; shortcut?: string }]>;
		class?: string;
	}

	let {
		commands,
		open = $bindable(false),
		label,
		placeholder,
		emptyMessage,
		shortcut = { key: 'k', mod: true },
		onselect,
		trigger,
		class: klass = ''
	}: Props = $props();

	const i18n = getLocale();
	const id = $props.id();
	const listId = `${id}-commands`;
	let field = $state<HTMLInputElement>();
	let results = $state<HTMLDivElement>();
	let query = $state('');
	let activeValue = $state<T>();

	function normalize(text: string) {
		return text.toLocaleLowerCase(i18n.locale).normalize('NFD').replace(/\p{M}/gu, '');
	}

	const options = $derived(
		commands.map((command, index) => ({
			command,
			id: `${listId}-${index}`,
			search: normalize(
				[command.label, command.description, command.group, ...(command.keywords ?? [])].join(' ')
			)
		}))
	);
	type Option = (typeof options)[number];
	const groups = $derived.by(() => {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- Groups are rebuilt in each derivation.
		const matches = new Map<string, Option[]>();
		const terms = normalize(query).trim().split(/\s+/);
		for (const option of options) {
			if (!terms.every((term) => option.search.includes(term))) continue;
			const group = option.command.group ?? '';
			const members = matches.get(group);
			if (members) members.push(option);
			else matches.set(group, [option]);
		}
		return [...matches];
	});
	const enabled = $derived(
		groups.flatMap(([, members]) => members.filter(({ command }) => !command.disabled))
	);
	const active = $derived(
		enabled.find(({ command }) => command.value === activeValue) ?? enabled[0]
	);

	$effect(() => {
		if (open) return;
		query = '';
		activeValue = undefined;
	});

	function show(event?: MouseEvent) {
		// Some browsers do not move focus to buttons on pointer activation.
		if (event?.currentTarget instanceof HTMLElement)
			event.currentTarget.focus({ preventScroll: true });
		open = true;
	}

	async function select(command: CommandPaletteCommand<T>) {
		if (command.disabled) return;
		if (open) {
			open = false;
			await tick();
		}
		onselect?.(command);
	}

	function globalKeydown(event: KeyboardEvent) {
		if (event.defaultPrevented || event.isComposing || event.getModifierState('AltGraph')) return;
		const palette = field?.closest('dialog');
		if (open ? !palette || !isTopModal(palette) : document.querySelector('dialog[open]')) return;
		if (shortcut && matchesShortcut(event, shortcut)) {
			event.preventDefault();
			if (!event.repeat) open = !open;
			return;
		}
		if (
			!open &&
			event
				.composedPath()
				.some(
					(target) =>
						target instanceof HTMLElement &&
						(target.isContentEditable || target.matches('input, textarea, select'))
				)
		)
			return;
		const command = commands.find(
			(command) => !command.disabled && command.shortcut && matchesShortcut(event, command.shortcut)
		);
		if (!command) return;
		event.preventDefault();
		if (!event.repeat) void select(command);
	}

	function search(event: Event & { currentTarget: HTMLInputElement }) {
		query = event.currentTarget.value;
		activeValue = undefined;
		if (results) results.scrollTop = 0;
	}

	function navigate(event: KeyboardEvent) {
		if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
			return;
		if (event.key === 'Enter') {
			event.preventDefault();
			if (active && !event.repeat) void select(active.command);
			return;
		}
		if (!active || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
		event.preventDefault();
		const offset = event.key === 'ArrowDown' ? 1 : -1;
		const next = enabled[(enabled.indexOf(active) + offset + enabled.length) % enabled.length];
		activeValue = next.command.value;
		results?.ownerDocument
			.getElementById(next.id)
			?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	}
</script>

<svelte:window onkeydown={globalKeydown} />

{@render trigger?.({ open, show, shortcut: shortcut ? shortcutLabel(shortcut, true) : undefined })}

<Overlay bind:open aria-label={label ?? i18n.text('Command palette')}>
	{#if open}
		<div class="sl-command-palette sl-card {klass}">
			<div class="search">
				<svg
					aria-hidden="true"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.7"
					stroke-linecap="round"
				>
					<circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.25 15.25 4 4" />
				</svg>
				<!-- svelte-ignore a11y_autofocus (the search is the initial control of the modal) -->
				<input
					bind:this={field}
					type="text"
					role="combobox"
					aria-label={i18n.text('Search commands')}
					aria-controls={groups.length ? listId : undefined}
					aria-expanded={!!groups.length}
					aria-autocomplete="list"
					aria-activedescendant={active?.id}
					autofocus
					autocomplete="off"
					spellcheck="false"
					placeholder={placeholder ?? i18n.text('Search commands…')}
					value={query}
					oninput={search}
					onkeydown={navigate}
				/>
				<button
					class="close"
					type="button"
					aria-label={i18n.text('Close command palette')}
					onclick={() => (open = false)}
				>
					<svg
						aria-hidden="true"
						viewBox="0 0 20 20"
						fill="none"
						stroke="currentColor"
						stroke-width="1.6"
						stroke-linecap="round"
					>
						<path d="m5 5 10 10M15 5 5 15" />
					</svg>
				</button>
			</div>
			<div class="results" bind:this={results}>
				{#if groups.length}
					<div class="matches" role="listbox" aria-label={i18n.text('Commands')} id={listId}>
						{#each groups as [group, members] (group)}
							{#if group}
								<div role="group" aria-label={group}>
									<div class="group-label" aria-hidden="true">{group}</div>
									{@render resultOptions(members)}
								</div>
							{:else}
								{@render resultOptions(members)}
							{/if}
						{/each}
					</div>
				{/if}
				<div role="status">
					{#if !groups.length}
						<p class="empty">{emptyMessage ?? i18n.text('No commands found')}</p>
					{:else if query.trim()}
						{@const count = groups.reduce((sum, [, members]) => sum + members.length, 0)}
						<span class="sl-sr-only">
							{i18n.text(count === 1 ? '1 command found' : '{count} commands found', { count })}
						</span>
					{/if}
				</div>
			</div>
		</div>
	{/if}
</Overlay>

{#snippet resultOptions(members: Option[])}
	{#each members as { command, id } (command.value)}
		<button
			class="option"
			type="button"
			role="option"
			tabindex="-1"
			{id}
			aria-label={command.label}
			aria-describedby={command.description ? `${id}-description` : undefined}
			aria-keyshortcuts={command.shortcut ? shortcutLabel(command.shortcut, true) : undefined}
			aria-selected={active?.command.value === command.value}
			disabled={command.disabled}
			onpointermove={(event) => {
				if (event.pointerType === 'mouse' && !command.disabled) activeValue = command.value;
			}}
			onmousedown={(event) => event.preventDefault()}
			onclick={() => void select(command)}
		>
			<span class="option-text">
				<span class="option-label">{command.label}</span>
				{#if command.description}
					<span class="description" id={`${id}-description`}>{command.description}</span>
				{/if}
			</span>
			{#if command.shortcut}
				{@const keys = shortcutLabel(command.shortcut)}
				{#if keys}<kbd aria-hidden="true">{keys}</kbd>{/if}
			{/if}
		</button>
	{/each}
{/snippet}

<style lang="sass">
.sl-command-palette
	display: grid
	grid-template-rows: auto minmax(0, 1fr)
	box-sizing: border-box
	inline-size: min(100%, var(--command-palette-width, 34rem))
	max-block-size: min(100%, var(--command-palette-max-height, 30rem))
	padding: 0
	border-radius: var(--command-palette-radius, calc(1.6 * var(--border-radius, 8px)))
	overflow: hidden
	color: var(--text-color)
	container-type: inline-size

.search
	display: grid
	grid-template-columns: auto minmax(0, 1fr) auto
	align-items: center
	gap: .625rem
	padding: .5rem .75rem
	border-block-end: 1px solid var(--frost-border-color)
	color: var(--hint-color)

	> svg
		inline-size: 1.25rem

	input
		box-sizing: border-box
		min-inline-size: 0
		min-block-size: var(--sl-control-height, 2rem)
		padding: .25rem .375rem
		border: 0
		border-radius: var(--border-radius, 8px)
		background: transparent
		color: var(--text-color)
		font: inherit

		&::placeholder
			color: var(--hint-color)

		&:focus-visible
			outline: var(--sl-focus-ring, 2px solid var(--accent))
			outline-offset: -2px

.results
	min-block-size: 0
	overflow: auto
	overscroll-behavior: contain
	scroll-behavior: auto
	scroll-padding-block: .375rem

.matches
	display: grid
	gap: .25rem
	padding: .375rem

.group-label
	padding: .375rem .625rem .25rem
	color: var(--hint-color)
	font-size: .75rem
	font-weight: 650
	overflow-wrap: anywhere

button
	border: 0
	border-radius: var(--border-radius, 8px)
	background: transparent
	color: inherit
	font: inherit
	cursor: pointer

	&:focus-visible
		outline: var(--sl-focus-ring, 2px solid var(--accent))
		outline-offset: -2px

.close
	display: grid
	place-items: center
	padding: 0
	inline-size: 2rem
	block-size: 2rem

	&:hover
		background: color-mix(in srgb, currentColor 7%, transparent)

	svg
		inline-size: 1rem

.option
	display: grid
	grid-template-columns: minmax(0, 1fr) auto
	align-items: center
	gap: .75rem
	box-sizing: border-box
	inline-size: 100%
	min-block-size: var(--sl-control-height, 2rem)
	padding: .5rem .625rem
	text-align: start

	&[aria-selected="true"]
		background: var(--command-palette-selection-background, var(--accent-soft))

	&:disabled
		color: var(--hint-color)
		cursor: default

button:enabled:active
	background-color: var(--sl-pressed)

.option-text
	display: grid
	gap: .125rem
	overflow-wrap: anywhere

.option-label
	font-size: .9375rem
	font-weight: 600

.description, .empty, kbd
	color: var(--hint-color)
	font-size: .8125rem

kbd
	max-inline-size: 11rem
	padding: .125rem .375rem
	border: 1px solid var(--input-border-color)
	border-radius: .375rem
	font-family: inherit
	text-align: center
	overflow-wrap: anywhere

.empty
	margin: 0
	padding: 1.5rem .875rem
	text-align: center
	overflow-wrap: anywhere

@container (max-width: 20rem)
	.option
		grid-template-columns: minmax(0, 1fr)
		gap: .25rem

	kbd
		justify-self: start

@media (pointer: coarse)
	.search input, .close, .option
		min-block-size: var(--sl-touch-target, 2.75rem)

	.close
		min-inline-size: var(--sl-touch-target, 2.75rem)

	.close, .option
		touch-action: manipulation

@media (forced-colors: active)
	.search, kbd
		border-color: ButtonText

	.option[aria-selected="true"]
		forced-color-adjust: none
		background: Highlight
		color: HighlightText

		.description, kbd
			color: inherit

		kbd
			border-color: HighlightText

	.option:disabled
		color: GrayText
</style>

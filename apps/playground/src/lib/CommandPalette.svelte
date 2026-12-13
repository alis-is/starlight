<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import type OverlayComponent from '@alis-is/starlight/dialogs/Overlay.svelte';
	import { catalog } from './catalog.ts';

	const id = $props.id();
	let Overlay = $state.raw<typeof OverlayComponent>();
	let open = $state(false);
	let failed = $state(false);
	let query = $state('');
	let index = $state(0);
	let field = $state<HTMLInputElement>();
	let results = $state<HTMLDivElement>();
	const normalize = (text: string) => text.toLowerCase().replace(/\s/g, '');
	const search = $derived(normalize(query));
	const matches = $derived(
		catalog.filter(
			({ label, group }) => normalize(label).includes(search) || normalize(group).includes(search)
		)
	);

	async function show() {
		query = '';
		index = 0;
		open = true;
		failed = false;
		if (!Overlay && !import.meta.env.SSR) {
			try {
				Overlay = (await import('@alis-is/starlight/dialogs/Overlay.svelte')).default;
			} catch {
				failed = true;
				open = false;
				return;
			}
		}
		await tick();
		if (results) results.scrollTop = 0;
		field?.focus();
	}

	function shortcut(event: KeyboardEvent) {
		if (
			event.defaultPrevented ||
			event.isComposing ||
			event.altKey ||
			!(event.ctrlKey || event.metaKey) ||
			event.key.toLowerCase() !== 'k'
		)
			return;
		if (!open && document.querySelector('dialog[open]')) return;
		event.preventDefault();
		if (event.repeat) return;
		if (open) open = false;
		else void show();
	}

	async function choose(name: string) {
		open = false;
		await tick();
		await goto(resolve(`/examples?example=${name}`));
	}

	function navigate(event: KeyboardEvent) {
		if (!matches.length || event.isComposing) return;
		if (event.key === 'Enter') {
			event.preventDefault();
			void choose(matches[index].value);
		} else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			index = (index + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length;
			results?.children[index]?.scrollIntoView({ block: 'nearest' });
		}
	}
</script>

<svelte:window onkeydown={shortcut} />

{#snippet magnifier()}
	<svg
		width="18"
		height="18"
		aria-hidden="true"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="1.8"
		stroke-linecap="round"
	>
		<circle cx="10.5" cy="10.5" r="7" /><path d="m16 16 5 5" />
	</svg>
{/snippet}

<button
	type="button"
	class="launcher"
	aria-label="Find component"
	aria-keyshortcuts="Control+k Meta+k"
	aria-haspopup="dialog"
	aria-busy={open && !Overlay}
	onclick={show}
>
	{@render magnifier()}
	<span>{open && !Overlay ? 'Loading…' : failed ? 'Retry search' : 'Find component'}</span>
	<kbd>
		{typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
			? '⌘ K'
			: 'Ctrl K'}
	</kbd>
</button>

{#if Overlay}
	<Overlay bind:open aria-label="Find component">
		{#if open}
			<div class="palette sl-card">
				<div class="search">
					{@render magnifier()}
					<input
						bind:this={field}
						bind:value={query}
						type="text"
						role="combobox"
						aria-label="Search components"
						aria-controls={id}
						aria-expanded="true"
						aria-autocomplete="list"
						aria-activedescendant={matches.length ? id + '-' + index : undefined}
						autocomplete="off"
						placeholder="Search components…"
						oninput={() => {
							index = 0;
							if (results) results.scrollTop = 0;
						}}
						onkeydown={navigate}
					/>
					<button type="button" aria-label="Close search" onclick={() => (open = false)}>
						<kbd>Esc</kbd>
					</button>
				</div>
				<div class="matches" bind:this={results} role="listbox" aria-label="Components" {id}>
					{#each matches as item, i (item.value)}
						<button
							type="button"
							role="option"
							aria-selected={i === index}
							tabindex="-1"
							id={id + '-' + i}
							onpointermove={() => (index = i)}
							onclick={() => choose(item.value)}
						>
							{item.label} <span>{item.group}</span>
						</button>
					{/each}
				</div>
				<div role="status">
					{#if !matches.length}<div class="empty">No components found</div>{:else if query}<span
							class="sl-sr-only"
						>
							{matches.length}
							{matches.length === 1 ? 'component' : 'components'}
						</span>{/if}
				</div>
			</div>
		{/if}
	</Overlay>
{/if}

<style lang="sass">
button
	color: inherit
	font: inherit
	border: none
	background: none
	cursor: pointer
	border-radius: var(--border-radius)

	&:focus-visible
		outline: var(--sl-focus-ring)
		outline-offset: 2px

kbd
	font: inherit
	font-size: .75rem
	border: 1px solid var(--input-border-color)
	padding: .1rem .35rem
	border-radius: .3rem
	color: var(--hint-color)

.launcher, .search
	display: flex
	align-items: center
	gap: .625rem
	color: var(--hint-color)

.launcher
	position: absolute
	inset-block-start: var(--spacing)
	inset-inline-start: calc(var(--nav-menu-size) + var(--spacing) * 2)
	z-index: 3
	background: var(--card-background-color)
	border: 1px solid var(--frost-border-color)
	padding: .375rem .625rem
	min-height: 2.4rem
	font-size: .85rem

	&:hover
		color: var(--text-color)
		border-color: var(--input-border-color)

	@media (max-width: 720px)
		span, kbd
			display: none

	@media (pointer: coarse)
		min-height: 2.75rem
		min-width: 2.75rem

.palette
	width: min(100%, 32rem)
	padding: 0
	overflow: hidden
	border-radius: calc(1.6 * var(--border-radius))

.search
	padding: 1rem
	border-bottom: 1px solid var(--frost-border-color)

	input
		min-width: 0
		flex: 1
		font: inherit
		color: var(--text-color)
		background: transparent
		border: none
		outline: none

	&:focus-within
		color: var(--accent)

.matches
	padding: .5rem
	height: min(48dvh, 23rem)
	overflow: auto
	overscroll-behavior: contain

	&:empty
		display: none

	button
		display: flex
		align-items: center
		justify-content: space-between
		gap: .5rem
		width: 100%
		padding: .65rem .875rem
		font-size: .925rem
		overflow-wrap: anywhere

		span
			font-size: .8rem
			color: var(--hint-color)

		&[aria-selected="true"]
			background: var(--accent-soft)
			color: var(--accent)

			@media (forced-colors: active)
				outline: 2px solid Highlight
				outline-offset: -2px

.empty
	text-align: center
	padding: 2rem 1rem
	color: var(--hint-color)
</style>

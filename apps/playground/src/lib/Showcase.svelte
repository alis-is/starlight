<script module lang="ts">
	import type { Component } from 'svelte';

	const demos = !import.meta.env.SSR
		? import.meta.glob<Component>('./demos/*.svelte', { import: 'default' })
		: {};
	const loaders = new WeakMap<Element, () => void>();
	let observer: IntersectionObserver | undefined;

	function reveal(entries: IntersectionObserverEntry[], observer: IntersectionObserver) {
		for (const { target, isIntersecting } of entries) {
			if (!isIntersecting) continue;
			observer.unobserve(target);
			loaders.get(target)?.();
			loaders.delete(target);
		}
	}
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';

	let {
		names,
		title = names[0],
		id = names[0],
		demo,
		height = 8,
		children
	}: {
		names: string[];
		title?: string;
		id?: string;
		demo?: string;
		height?: number;
		children?: Snippet;
	} = $props();

	let pending = $state.raw<Promise<Component>>();
	function load() {
		if (children || pending) return;
		pending = demo
			? demos[`./demos/${demo}.svelte`]()
			: import('./samples.ts').then(({ loadPreview }) => loadPreview(names[0]));
	}

	function observe(node: HTMLElement) {
		if (children) return;
		if (!window.IntersectionObserver || location.hash === '#' + id) {
			load();
			return;
		}
		observer ??= new IntersectionObserver(reveal, { rootMargin: '96px 0px' });
		loaders.set(node, load);
		observer.observe(node);
		return {
			destroy() {
				observer?.unobserve(node);
				loaders.delete(node);
			}
		};
	}
</script>

{#snippet links()}
	<div class="links">
		{#each names as name (name)}
			<a
				href={resolve(`/examples?example=${name}`)}
				data-example={name}
				aria-label="Open {name} example and source"
				onfocus={load}
			>
				{names.length === 1 && name === title ? 'View code' : name}<span aria-hidden="true">
					↗
				</span>
			</a>
		{/each}
	</div>
{/snippet}

<section {id} data-testid={'section-' + id} use:observe>
	<header>
		<h2 id="{id}-heading">{title}</h2>
		{#if names.length > 3}
			<details>
				<summary onfocus={load}>Examples ({names.length})</summary>
				{@render links()}
			</details>
		{:else}
			{@render links()}
		{/if}
	</header>
	{#if children}
		{@render children()}
	{:else if pending}
		{#await pending}
			{@render placeholder()}
		{:then Preview}
			<div class="sample"><Preview /></div>
		{:catch}
			<p role="alert">
				Couldn’t load {title}.
				<button
					type="button"
					onclick={() => {
						pending = undefined;
						load();
					}}
				>
					Try again
				</button>
			</p>
		{/await}
	{:else}
		{@render placeholder()}
	{/if}
</section>

{#snippet placeholder()}
	<div class="placeholder" style:min-block-size={height + 'rem'} aria-busy={!!pending}>
		{#if pending}<span class="sl-sr-only">Loading {title}</span>{/if}
	</div>
{/snippet}

<style lang="sass">
section
	scroll-margin-block-start: 4.5rem
	min-inline-size: 0

header, .links
	display: flex
	align-items: center
	flex-wrap: wrap

header
	justify-content: space-between
	gap: .5rem 1rem
	margin-block-end: 1.25rem
	overflow-wrap: anywhere

	h2
		margin: 0

.links
	gap: .25rem 1rem

details
	text-align: end
	min-inline-size: 0

	&[open]
		flex: 1 1 100%

		.links
			margin-block-start: .5rem

summary, a, button
	color: var(--hint-color)
	font: inherit
	font-size: .85rem
	font-weight: 500
	text-decoration: none
	border: none
	background: none
	cursor: pointer
	padding-block: .125rem

	&:hover, &:focus-visible
		color: var(--accent)
		text-decoration: underline
		text-underline-offset: .25em

a span
	margin-inline-start: .25rem
	color: var(--accent)

.placeholder
	background: var(--sl-muted, currentColor)
	opacity: .06
	border-radius: var(--border-radius)

.sample
	display: grid
	grid-template-columns: minmax(0, 1fr)
	gap: var(--spacing)
	overflow-wrap: anywhere
</style>

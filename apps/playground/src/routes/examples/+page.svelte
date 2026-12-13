<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { catalog } from '#lib/catalog.ts';
	import { defaults, loadEssential, type ExampleProperties } from '#lib/example-properties.ts';
	import { inspectMotion } from '#lib/inspect-motion.ts';
	import { loadPreview } from '#lib/samples.ts';
	import type { Theme } from '#lib/theme.ts';

	let width = $state(0);
	let comparing = $state(false);
	let rate = $state(1);
	let pair = $state<Theme[]>(['dark', 'light']);
	let css = $state('');
	let settings = $state({ accent: '', radius: '', fontFamily: '', fontSize: '' });
	let density = $state('');
	let embedded = $state(false);
	let mounted = $state(false);
	let revision = $state(0);
	let config = $state(defaults());
	let feedback = $state<{ source: string; status: 'copied' | 'manual' }>();

	const url = $derived(page.shallow?.url ?? page.url);
	const standalone = $derived(mounted && url.searchParams.get('preview') === '1');
	const exampleName = $derived(mounted ? url.searchParams.get('example') : null);
	const selected = $derived(catalog.find((item) => item.value === exampleName) ?? catalog[0]);
	const active = $derived(selected.value);
	const essential = $derived(selected.group === 'Essentials');
	const essentialName = $derived(active as keyof ExampleProperties);
	const properties = $derived(essential ? config[essentialName] : undefined);
	const local = $derived(mounted && (standalone || !(width || comparing)));
	const preview = $derived(local && !essential ? loadPreview(active) : undefined);
	const essentialPreview = $derived(
		!import.meta.env.SSR && local && essential ? loadEssential(essentialName) : undefined
	);
	const workbench = $derived(
		!import.meta.env.SSR && mounted && !standalone
			? import('#lib/ExampleWorkbench.svelte')
			: undefined
	);

	// Read the bookmark before mounting an example on this prerendered route.
	onMount(() => {
		mounted = true;
		embedded = window.parent !== window && standalone;
		if (!embedded) return;
		function sync(event: MessageEvent) {
			if (
				event.origin !== location.origin ||
				event.source !== window.parent ||
				event.data?.type !== 'preview-settings' ||
				event.data.name !== active
			)
				return;
			css = event.data.css;
			density = event.data.density;
			rate = event.data.rate;
			document.documentElement.className = event.data.theme;
			if (properties && event.data.properties) Object.assign(properties, event.data.properties);
			revision = event.data.revision;
		}
		window.addEventListener('message', sync);
		window.parent.postMessage('preview-ready', location.origin);
		return () => window.removeEventListener('message', sync);
	});

	function toggleStandalone() {
		const params = new SvelteURLSearchParams(url.search);
		params.set('example', active);
		if (standalone) params.delete('preview');
		else params.set('preview', '1');
		void goto(resolve(`/examples?${params}`), { shallow: true, reset: true });
	}

	function selectExample(value: string) {
		if (value === active) return;
		const params = new SvelteURLSearchParams(url.search);
		params.set('example', value);
		void goto(resolve(`/examples?${params}${url.hash}`), { shallow: true });
	}
</script>

{#snippet canvas()}
	<div
		class="canvas"
		class:sample={!essential}
		use:inspectMotion={rate}
		data-testid="preview"
		data-sl-theme=""
		data-sl-density={density || undefined}
		style={css}
	>
		{#if essentialPreview && properties}
			{#await essentialPreview}
				<p role="status">Loading {active}…</p>
			{:then Preview}
				{#key active}
					{#key revision}<Preview {...properties} />{/key}
				{/key}
			{:catch}
				<p role="alert">Couldn’t load {active}.</p>
			{/await}
		{:else if preview}
			{#await preview}
				<p role="status">Loading {active}…</p>
			{:then Preview}
				{#key revision}<Preview />{/key}
			{:catch}
				<p role="alert">Couldn’t load {active}.</p>
			{/await}
		{/if}
	</div>
{/snippet}

{#if standalone}
	<div class="standalone" class:embedded>
		<h1 class="sl-sr-only">{active} preview</h1>
		{#if !embedded}
			<button class="exit" type="button" onclick={toggleStandalone}>← Back to examples</button>
		{/if}
		{@render canvas()}
	</div>
{:else}
	<div class="demo-page">
		<h1>Live examples</h1>
		{#if workbench}
			{#await workbench}
				<p role="status">Loading examples…</p>
			{:then { default: ExampleWorkbench }}
				<ExampleWorkbench
					{selected}
					{canvas}
					{selectExample}
					{toggleStandalone}
					bind:width
					bind:comparing
					bind:rate
					bind:pair
					bind:css
					bind:density
					bind:settings
					bind:config
					bind:revision
					bind:feedback
				/>
			{:catch}
				<p role="alert">Couldn’t load the examples workbench. Reload the page to try again.</p>
			{/await}
		{/if}
	</div>
{/if}

<style lang="sass">
.standalone
	--button-width: auto
	box-sizing: border-box
	display: grid
	grid-template-columns: minmax(0, 1fr)
	align-items: center
	min-height: 100dvh
	padding: 4rem clamp(1rem, 3vw, 2rem)

	&.embedded
		padding-block: 1.5rem

.exit
	position: absolute
	inset: 1rem auto auto 1rem
	padding: .5rem .85rem
	font: inherit
	font-size: .875rem
	color: var(--hint-color)
	background: var(--card-background-color)
	border: 1px solid var(--input-border-color)
	border-radius: var(--border-radius)
	cursor: pointer
	transition: color var(--sl-duration), background var(--sl-duration)

	&:hover
		color: var(--text-color)
		background: var(--box-background-color)

	&:focus-visible
		outline: var(--sl-focus-ring)
		outline-offset: 1px

.canvas
	flex: 1
	display: grid
	align-items: center
	justify-items: center
	grid-template-columns: minmax(0, 1fr)
	min-height: 10rem
	width: min(100%, 22rem)
	margin: auto
	max-width: 100%
	gap: 1rem
	overflow-wrap: anywhere

	&.sample
		width: min(100%, 36rem)

	@media (max-width: 810px)
		min-height: 5rem

.standalone .canvas
	width: min(100%, 48rem)
	min-height: 10rem
</style>

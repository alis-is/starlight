<script lang="ts">
	import { Button, Input, Select, Slider, Tabs, Toggle } from '@alis-is/starlight';
	import SuccessMark from '@alis-is/starlight/internal/SuccessMark.svelte';
	import type { ComponentProps, Snippet } from 'svelte';
	import { catalog } from '#lib/catalog.ts';
	import { defaults, variants, type ExampleProperties } from '#lib/example-properties.ts';
	import HighlightedCode from '#lib/HighlightedCode.svelte';
	import PreviewFrame from '#lib/PreviewFrame.svelte';
	import ReviewTools from '#lib/ReviewTools.svelte';
	import ThemeEditor from '#lib/ThemeEditor.svelte';
	import type { Theme } from '#lib/theme.ts';

	interface Props {
		selected: (typeof catalog)[number];
		canvas: Snippet;
		selectExample: (value: string) => void;
		toggleStandalone: () => void;
		width: number;
		comparing: boolean;
		rate: number;
		pair: Theme[];
		css: string;
		density: string;
		settings: ComponentProps<typeof ThemeEditor>['settings'];
		config: ExampleProperties;
		revision: number;
		feedback?: { source: string; status: 'copied' | 'manual' };
	}

	let {
		selected,
		canvas,
		selectExample,
		toggleStandalone,
		width = $bindable(),
		comparing = $bindable(),
		rate = $bindable(),
		pair = $bindable(),
		css = $bindable(),
		density = $bindable(),
		settings = $bindable(),
		config = $bindable(),
		revision = $bindable(),
		feedback = $bindable()
	}: Props = $props();
	const active = $derived(selected.value);
	const tabs = $derived(catalog.filter((item) => item.group === selected.group));
	const essential = $derived(selected.group === 'Essentials');
	const properties = $derived(essential ? config[active as keyof ExampleProperties] : undefined);
	let source: HTMLElement;

	const sources = import.meta.glob<string>('./samples/*.svelte', {
		query: '?raw',
		import: 'default'
	});
	const sampleSource = $derived(essential ? undefined : sources[`./samples/${active}.svelte`]());

	const devices = [
		{ name: 'Fit', width: 0, path: 'M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4' },
		{ name: 'Mobile', width: 375, path: 'M7 2h10v20H7zM11 19h2' },
		{ name: 'Tablet', width: 768, path: 'M4 2h16v20H4zM11 19h2' },
		{ name: 'Desktop', width: 1280, path: 'M2 4h20v13H2zM12 17v4m-4 0h8' }
	];

	// Use the very same props for the rendered component and the copied Svelte.
	function attribute(name: string, value: unknown) {
		if (value === '' && (name === 'prefix' || name === 'suffix')) return '';
		if (value === true) return name;
		// The password visibility toggle is enabled by default.
		if (value === false && name !== 'passwordToggle') return '';
		if (typeof value === 'string' && !/[&"{}<>\n]/.test(value)) return name + '="' + value + '"';
		return name + '={' + JSON.stringify(value).replaceAll('<', '\\u003c') + '}';
	}
	const code = $derived.by(() => {
		const component = active === 'Password' ? 'Input' : active;
		const props = Object.entries(properties ?? {})
			.map(([key, value]) => attribute(key, value))
			.filter(Boolean);
		return `<script>\n  import '@alis-is/starlight/core.sass';\n  import { ${component} } from '@alis-is/starlight';\n\x3c/script>\n\n<${component}\n  ${props.join('\n  ')}\n/>`;
	});

	async function copy(snapshot: string) {
		try {
			await navigator.clipboard.writeText(snapshot);
			feedback = { source: snapshot, status: 'copied' };
		} catch {
			if (source?.textContent !== snapshot) return;
			const range = document.createRange();
			range.selectNodeContents(source);
			window.getSelection()?.removeAllRanges();
			window.getSelection()?.addRange(range);
			feedback = { source: snapshot, status: 'manual' };
		}
	}
</script>

{#snippet sourcePanel(markup: string)}
	{@const copyState = feedback?.source === markup ? feedback.status : 'idle'}
	<div class="code">
		<div class="bar">
			<h2>Svelte</h2>
			<Button variant="secondary" onclick={() => copy(markup)}>
				<span class="copy" aria-live="polite">
					{#if copyState === 'copied'}<SuccessMark /> Copied{:else}Copy code{/if}
				</span>
			</Button>
		</div>
		{#if copyState === 'manual'}<p role="status">
				Code selected. Use your device’s Copy command.
			</p>{/if}
		<pre><code bind:this={source}><HighlightedCode code={markup} /></code></pre>
	</div>
{/snippet}

{#snippet liveExample()}
	{#if comparing}
		<div class="pair">
			{#each pair as selectedTheme, i (i)}
				{#key active}
					<PreviewFrame
						name={active}
						{width}
						{css}
						{density}
						{properties}
						{revision}
						{rate}
						{selectedTheme}
						position={i ? 'Second' : 'First'}
					/>
				{/key}
			{/each}
		</div>
	{:else if width}
		{#key active}
			<PreviewFrame name={active} {width} {css} {density} {properties} {revision} {rate} />
		{/key}
	{:else}
		{@render canvas()}
	{/if}
{/snippet}

<div class="catalog">
	<Select
		label="Browse examples"
		options={catalog}
		value={selected}
		searchable
		onselect={(item) => selectExample(item.value)}
	/>
	<div class="tools">
		<div class="devices" role="group" aria-label="Preview width">
			{#each devices as device (device.width)}
				<button
					type="button"
					aria-pressed={width === device.width}
					aria-label={device.name}
					title={device.width ? device.name + ' · ' + device.width + ' px' : 'Fit preview'}
					onclick={() => (width = device.width)}
				>
					<svg
						width="18"
						height="18"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="1.7"
						stroke-linejoin="round"
						stroke-linecap="round"
						aria-hidden="true"
					>
						<path d={device.path} />
					</svg>
				</button>
			{/each}
		</div>
		<div class="actions">
			<ThemeEditor bind:settings bind:css bind:density />
			<button
				type="button"
				class="expand"
				aria-label="Standalone preview"
				title="Standalone preview"
				onclick={toggleStandalone}
			>
				<svg
					width="18"
					height="18"
					viewBox="0 0 24 24"
					stroke="currentColor"
					stroke-width="1.7"
					stroke-linejoin="round"
					stroke-linecap="round"
					fill="none"
					aria-hidden="true"
				>
					<path d="M14 4h6v6m0-6-7 7M10 20H4v-6m0 6 7-7" />
				</svg>
			</button>
		</div>
	</div>
</div>
<Tabs label="Component" {tabs} value={active} onchange={selectExample}>
	{#snippet panel()}
		<ReviewTools name={active} bind:comparing bind:pair bind:rate />
		{#if sampleSource}
			<div class="workbench sample">
				<div class="preview">
					<div class="bar">
						<h2>{active}{width ? ` · ${width} px` : ''}</h2>
						<Button
							variant="ghost"
							label="Reset"
							onclick={() => {
								revision++;
								feedback = undefined;
							}}
						/>
					</div>
					{@render liveExample()}
				</div>
				{#await sampleSource}
					<div class="code" role="status">Loading Svelte source…</div>
				{:then markup}
					{@render sourcePanel(markup)}
				{:catch}
					<div class="code" role="alert">Couldn’t load the Svelte source.</div>
				{/await}
			</div>
		{:else}
			<div class="workbench" class:comparing>
				<div class="preview">
					<h2>Preview{width ? ` · ${width} px` : ''}</h2>
					{@render liveExample()}
				</div>
				<div class="controls">
					<div class="bar">
						<h2>Properties</h2>
						<Button
							variant="ghost"
							label="Reset"
							onclick={() => {
								config = defaults();
								revision++;
								feedback = undefined;
							}}
						/>
					</div>
					{#if active === 'Button'}
						<Input label="Label" bind:value={config.Button.label} />
						<Select
							label="Variant"
							options={variants.map((value) => ({ label: value, value }))}
							value={{ label: config.Button.variant, value: config.Button.variant }}
							onselect={({ value }) => {
								config.Button.variant = value;
							}}
						/>
						<Toggle label="Loading" bind:checked={config.Button.loading} />
						<Toggle label="Success" bind:checked={config.Button.success} />
						<Toggle label="Failure" bind:checked={config.Button.failure} />
						<Toggle label="Disabled" bind:checked={config.Button.disabled} />
					{:else if active === 'Input'}
						<Input label="Label" bind:value={config.Input.label} />
						<Input label="Placeholder" bind:value={config.Input.placeholder} />
						<Input label="Prefix" bind:value={config.Input.prefix} />
						<Input label="Suffix" bind:value={config.Input.suffix} />
						<Toggle label="Character count" bind:checked={config.Input.characterCount} />
						<Slider
							label="Character limit"
							min={1}
							max={120}
							bind:value={config.Input.maxlength}
							showValue
						/>
						<Toggle label="Clearable" bind:checked={config.Input.clearable} />
						<Toggle label="Success" bind:checked={config.Input.success} />
						<Toggle label="Disabled" bind:checked={config.Input.disabled} />
					{:else if active === 'Password'}
						<Input label="Label" bind:value={config.Password.label} />
						<Input label="Placeholder" bind:value={config.Password.placeholder} />
						<Toggle label="Strength feedback" bind:checked={config.Password.passwordStrength} />
						<Toggle label="Visibility toggle" bind:checked={config.Password.passwordToggle} />
						<Toggle label="Disabled" bind:checked={config.Password.disabled} />
					{:else if active === 'Select'}
						<Input label="Label" bind:value={config.Select.label} />
						<Toggle label="Searchable" bind:checked={config.Select.searchable} />
						<Toggle label="Disabled" bind:checked={config.Select.disabled} />
					{:else if active === 'Spinner'}
						<Select
							label="Variant"
							options={['star', 'ring'].map((value) => ({ label: value, value }))}
							value={{ label: config.Spinner.variant, value: config.Spinner.variant }}
							onselect={({ value }) => {
								config.Spinner.variant = value;
							}}
						/>
						<Slider label="Size" min={16} max={64} bind:value={config.Spinner.size} showValue />
					{:else}
						<Input label="Title" bind:value={config.EmptyState.title} />
						<Input label="Description" bind:value={config.EmptyState.description} />
					{/if}
				</div>
				{@render sourcePanel(code)}
			</div>
		{/if}
	{/snippet}
</Tabs>

{#await import('#lib/ApiReference.svelte') then { default: ApiReference }}
	<ApiReference name={active} />
{/await}

<style lang="sass">
.tools, .devices, .actions
	display: flex
	align-items: center
	gap: .5rem

.tools
	flex-wrap: wrap

.devices, .expand
	background: var(--card-background-color)
	border: 1px solid var(--input-border-color)
	border-radius: var(--border-radius)

.devices
	gap: .125rem
	padding: .1875rem

.devices button, .expand
	color: var(--hint-color)
	display: grid
	place-items: center
	font: inherit
	cursor: pointer
	transition: color var(--sl-duration), background var(--sl-duration)

	&:hover
		color: var(--text-color)
		background: var(--box-background-color)

	&:focus-visible
		outline: var(--sl-focus-ring)
		outline-offset: 1px

.devices button
	width: 2rem
	aspect-ratio: 1
	background: none
	border: none
	border-radius: calc(var(--border-radius) - 3px)

	&[aria-pressed="true"]
		color: var(--accent)
		background: var(--accent-soft)

		@media (forced-colors: active)
			outline: 1px solid Highlight

.expand
	width: 2.5rem
	aspect-ratio: 1

@media (pointer: coarse)
	.devices button, .expand
		width: var(--sl-touch-target)

.catalog
	justify-content: space-between
	display: flex
	align-items: center
	flex-wrap: wrap
	gap: .75rem 1.25rem
	color: var(--hint-color)
	font-size: .875rem

	> :global(.sl-field)
		width: min(100%, 22rem)

.pair
	display: grid
	grid-template-columns: minmax(0, 1fr) minmax(0, 1fr)
	gap: .75rem

	@media (max-width: 640px)
		grid-template-columns: minmax(0,1fr)

.workbench
	margin-block-start: .625rem
	--button-width: auto
	display: grid
	grid-template-columns: minmax(0, 1fr) minmax(16rem, 34%)
	grid-template-areas: "preview controls" "code controls"
	background: var(--frost-border-color)
	border: 1px solid var(--frost-border-color)
	border-radius: var(--border-radius)
	overflow: hidden
	gap: 1px

	&.comparing
		grid-template-columns: minmax(0,1fr)
		grid-template-areas: "preview" "controls" "code"

	&.sample
		grid-template-columns: minmax(0, 1fr)
		grid-template-areas: "preview" "code"

	> div
		background: var(--card-background-color)
		padding: clamp(1rem, 2vw, 1.5rem)
		min-width: 0

	h2
		font-size: .95rem
		margin: 0

	.preview
		grid-area: preview
		display: flex
		flex-direction: column
		gap: 1rem

		h2
			display: flex
			align-items: center
			min-height: 2.35rem

	.controls
		--checkbox-label-padding-left: .625rem
		grid-area: controls
		display: flex
		flex-direction: column
		gap: 1rem
		font-size: .925rem

	.bar, .copy
		display: flex
		align-items: center
		justify-content: space-between
		gap: .4em
		flex-wrap: wrap

	.code
		grid-area: code
		background: var(--box-background-color)

	pre
		white-space: pre-wrap
		font-size: .875rem
		line-height: 1.65
		margin: 1rem 0 0
		tab-size: 2

	@media (max-width: 810px)
		grid-template-columns: minmax(0, 1fr)
		grid-template-areas: "preview" "controls" "code"
</style>

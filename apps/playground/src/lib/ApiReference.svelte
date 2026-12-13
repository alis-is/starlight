<script lang="ts">
	import loadApis from 'virtual:starlight-api';
	import {
		apiPropCategories,
		matchesPropCategory,
		referenceName,
		type ApiCssVariable,
		type ApiProp,
		type ReferenceApi
	} from './api-reference.ts';

	let { name }: { name: string } = $props();
	const id = $props.id();
	const component = $derived(referenceName(name));
	const reference = $derived(
		Object.hasOwn(loadApis, component) ? loadApis[component]() : undefined
	);

	const filters = [
		'All',
		...apiPropCategories,
		'Methods',
		'Types',
		'CSS variables',
		'Accessibility'
	] as const;
	type Filter = (typeof filters)[number];
	let selection = $state<{ component: string; query: string; filter: Filter }>();
	let expandedAttributes = $state<string>();
	let expandedVariables = $state<string>();
	let inheritedResult = $state.raw<{ api: ReferenceApi; props?: ApiProp[] }>();
	const query = $derived(selection?.component === component ? selection.query : '');
	const filter = $derived(selection?.component === component ? selection.filter : 'All');
	const term = $derived(query.trim().toLowerCase());
	const needsAttributes = $derived(expandedAttributes === component || !!term || filter !== 'All');
	const matching = (...fields: (string | undefined)[]) =>
		!term || fields.some((field) => field?.toLowerCase().includes(term));

	function hasInherited(api: ReferenceApi, category: Filter) {
		return (
			api.inherited &&
			(category === 'All' || api.inherited.categories.some((option) => option === category))
		);
	}

	$effect(() => {
		const source = reference;
		const category = filter;
		if (!source || !needsAttributes) return;

		let current = true;
		void source.then(
			async (api) => {
				const attributes = api.inherited;
				if (!current || inheritedResult?.api === api || !attributes || !hasInherited(api, category))
					return;
				try {
					const props = await attributes.load();
					if (current) inheritedResult = { api, props };
				} catch {
					if (current) inheritedResult = { api };
				}
			},
			() => {}
		);
		return () => {
			current = false;
		};
	});

	function visibleProp(prop: ApiProp) {
		const category =
			filter === 'All' ||
			apiPropCategories.some((option) => option === filter && matchesPropCategory(prop, option));
		return category && matching(prop.name, prop.type, prop.description, prop.defaultValue);
	}

	function setQuery(value: string) {
		selection = { component, query: value, filter };
	}

	function setFilter(value: Filter) {
		selection = { component, query, filter: value };
	}
</script>

{#snippet description(text: string)}
	{#each text.split(/(`[^`]+`)/g) as fragment, index (index)}
		{#if fragment.startsWith('`') && fragment.endsWith('`') && fragment.length > 1}
			<code>{fragment.slice(1, -1)}</code>
		{:else}
			{fragment}
		{/if}
	{/each}
{/snippet}

{#snippet propertyTable(label: string, props: ApiProp[])}
	<table aria-label={label}>
		<colgroup>
			<col class="property-column" />
			<col />
			<col class="default-column" />
		</colgroup>
		<thead>
			<tr>
				<th scope="col">Name</th>
				<th scope="col">Type</th>
				<th scope="col">Default</th>
			</tr>
		</thead>
		<tbody>
			{#each props as prop (prop.name)}
				<tr>
					<th scope="row">
						<code class="member">{prop.name}</code>
						{#if prop.required || prop.bindable}
							<div class="markers">
								{#if prop.required}<span class="marker required">Required</span>{/if}
								{#if prop.bindable}<code class="marker">bind:{prop.name}</code>{/if}
							</div>
						{/if}
					</th>
					<td>
						<code class="signature">{prop.type}</code>
						{#if prop.description}<p class="description">
								{@render description(prop.description)}
							</p>{/if}
					</td>
					<td>
						{#if prop.defaultValue === undefined}
							<span class="unset" aria-label="No default">—</span>
						{:else}
							<code class="signature default">{prop.defaultValue}</code>
						{/if}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/snippet}

{#snippet variableTable(variables: ApiCssVariable[])}
	<table class="variables" aria-label="{component} CSS variables">
		<colgroup>
			<col />
			<col />
			<col />
		</colgroup>
		<thead>
			<tr>
				<th scope="col">Variable</th>
				<th scope="col">Controls</th>
				<th scope="col">Default or fallback</th>
			</tr>
		</thead>
		<tbody>
			{#each variables as variable (variable.name)}
				<tr>
					<th scope="row"><code class="member">{variable.name}</code></th>
					<td>
						{#if variable.description}
							{@render description(variable.description)}
						{:else}
							<code class="signature">{variable.properties.join(', ')}</code>
						{/if}
					</td>
					<td>
						{#if variable.defaultValue}
							<code class="signature default">{variable.defaultValue}</code>
						{:else}
							<span class="unset">Unset</span>
						{/if}
						{#if variable.otherDefaults}
							<p class="description">Varies by theme, layout, or state.</p>
						{/if}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/snippet}

{#if reference}
	<section class="reference" aria-labelledby="{id}-heading">
		<header>
			<div>
				<h2 id="{id}-heading">API reference</h2>
				<p class="component">
					<code>
						{component}{#await reference then api}{api.generics
								? '<' + api.generics + '>'
								: ''}{/await}
					</code>
				</p>
			</div>
			{#await reference then api}
				<code class="import">{api.importStatement}</code>
			{/await}
		</header>

		{#await reference}
			<p class="state" role="status">Loading {component} API…</p>
		{:then api}
			{@const props = api.props.filter(visibleProp)}
			{@const showInherited = hasInherited(api, filter)}
			{@const attributes = inheritedResult?.api === api ? inheritedResult : undefined}
			{@const inherited =
				showInherited && needsAttributes ? attributes?.props?.filter(visibleProp) : undefined}
			{@const inheritedCount = showInherited ? (inherited?.length ?? api.inherited?.count ?? 0) : 0}
			{@const methods = ['All', 'Methods'].includes(filter)
				? api.methods.filter((method) =>
						matching(method.name, method.signature, method.description)
					)
				: []}
			{@const types = ['All', 'Types'].includes(filter)
				? api.types.filter((type) => matching(type.name, type.declaration))
				: []}
			{@const signatures =
				filter === 'All' ? api.indexSignatures.filter((signature) => matching(signature)) : []}
			{@const showCss = filter === 'All' || filter === 'CSS variables'}
			{@const variables = showCss
				? api.cssVariables.filter((variable) =>
						matching(
							variable.name,
							variable.description,
							variable.defaultValue,
							...variable.properties
						)
					)
				: []}
			{@const emptyCss = showCss && !term && !api.cssVariables.length}
			{@const checks =
				filter === 'All' || filter === 'Accessibility'
					? api.accessibility.filter((check) => matching(check, 'Accessibility checklist'))
					: []}
			{@const available = filters.filter((option) => {
				if (option === 'All' || option === 'CSS variables' || option === 'Accessibility')
					return true;
				if (option === 'Types') return api.types.length > 0;
				if (option === 'Methods') return api.methods.length > 0;
				return (
					api.inherited?.categories.includes(option) ||
					api.props.some((prop) => matchesPropCategory(prop, option))
				);
			})}
			{#if api.description}<p class="intro">{@render description(api.description)}</p>{/if}
			<div class="toolbar">
				<div class="search">
					<label class="visually-hidden" for="{id}-search">Filter API</label>
					<input
						id="{id}-search"
						type="search"
						value={query}
						placeholder="Filter by name, type, or description"
						aria-controls="{id}-results"
						oninput={(event) => setQuery(event.currentTarget.value)}
						onkeydown={(event) => {
							if (event.key === 'Escape' && query) {
								event.preventDefault();
								event.stopPropagation();
								setQuery('');
							}
						}}
					/>
					{#if query}
						<button
							type="button"
							class="clear"
							aria-label="Clear API filter"
							onclick={() => {
								setQuery('');
								document.getElementById(id + '-search')?.focus();
							}}
						>
							×
						</button>
					{/if}
				</div>
				<div role="group" aria-label="API categories" class="filters">
					{#each available as option (option)}
						<button
							type="button"
							aria-controls="{id}-results"
							aria-pressed={filter === option}
							onclick={() => setFilter(option)}
						>
							{option}
						</button>
					{/each}
				</div>
			</div>

			<div class="results" id="{id}-results">
				{#if props.length}
					{@render propertyTable(component + ' props', props)}
				{/if}
				{#each signatures as signature (signature)}
					<p class="note"><strong>Additional props</strong> <code>{signature}</code></p>
				{/each}
				{#if inheritedCount}
					<details
						open={!!term || filter !== 'All'}
						ontoggle={(event) => {
							expandedAttributes = event.currentTarget.open ? component : undefined;
						}}
					>
						<summary>
							Inherited HTML attributes
							{#if inherited || (!term && filter === 'All')}
								<span class="muted">{inheritedCount}</span>
							{/if}
						</summary>
						{#if needsAttributes}
							{#if inherited}
								{#if api.inheritedFrom.length}
									<p class="note"><code>{api.inheritedFrom.join(' & ')}</code></p>
								{/if}
								{@render propertyTable(component + ' inherited HTML attributes', inherited)}
							{:else if attributes}
								<p class="state" role="status">
									Couldn’t load inherited HTML attributes. Reload the page to try again.
								</p>
							{:else}
								<p class="state" role="status">Loading inherited HTML attributes…</p>
							{/if}
						{/if}
					</details>
				{/if}
				{#if methods.length}
					<div class="method-block">
						<h3>Instance methods</h3>
						<p class="muted">Access these methods through <code>bind:this</code>.</p>
						<ul>
							{#each methods as method (method.signature)}
								<li>
									<code class="signature">{method.signature}</code>
									{#if method.description}<p class="description">
											{@render description(method.description)}
										</p>{/if}
								</li>
							{/each}
						</ul>
					</div>
				{/if}
				{#if types.length}
					<div class="type-block">
						<h3>Related types</h3>
						{#each types as type (type.declaration)}
							<details>
								<summary><code>{type.name}</code></summary>
								<pre><code>{type.declaration}</code></pre>
							</details>
						{/each}
					</div>
				{/if}
				{#if variables.length || emptyCss}
					<details
						open={filter === 'CSS variables' || !!term}
						ontoggle={(event) => {
							expandedVariables = event.currentTarget.open ? component : undefined;
						}}
					>
						<summary>CSS variables <span class="muted">{variables.length}</span></summary>
						{#if emptyCss}
							<p class="state">This component exposes no CSS variables.</p>
						{:else if expandedVariables === component || filter === 'CSS variables' || term}
							<p class="note">
								Set variables on the component or an ancestor. For portalled content, set them on
								the theme root. Theme defaults shown here use dark mode.
							</p>
							{@render variableTable(variables)}
						{/if}
					</details>
				{/if}
				{#if checks.length}
					<details open={filter === 'Accessibility' || !!term}>
						<summary>Accessibility checklist</summary>
						<ul class="checklist" aria-label="{component} accessibility checklist">
							{#each checks as check (check)}
								<li>{@render description(check)}</li>
							{/each}
						</ul>
					</details>
				{/if}
				{#if !props.length && !inheritedCount && !methods.length && !types.length && !signatures.length && !variables.length && !checks.length && !emptyCss}
					<p class="state" role="status">
						{term || filter !== 'All'
							? 'No matching API entries.'
							: 'This component declares no props or instance methods.'}
					</p>
				{/if}
			</div>
		{:catch}
			<p class="state" role="status">
				Couldn’t load the {component} API. Reload the page to try again.
			</p>
		{/await}
	</section>
{/if}

<style lang="sass">
.reference
	min-width: 0
	padding: 0
	overflow: hidden

header
	display: flex
	align-items: end
	justify-content: space-between
	flex-wrap: wrap
	gap: .85rem 2rem
	padding: 1.15rem clamp(1rem, 3vw, 1.6rem)
	background: linear-gradient(110deg, var(--accent-soft), transparent 80%)
	border-bottom: 1px solid var(--frost-border-color)

	> div
		min-width: 0

.reference h2
	margin: 0 0 .4rem
	font-size: .84rem
	font-weight: 600
	color: var(--hint-color)

p
	margin: 0

.component
	font-size: clamp(1.05rem, 2.4vw, 1.45rem)
	font-weight: 650
	letter-spacing: -.025em

.import
	overflow-wrap: anywhere
	padding: .4rem .6rem
	background: var(--box-background-color)
	border: 1px solid var(--input-border-color)
	border-radius: var(--border-radius)
	font-size: .775rem
	line-height: 1.5

.intro
	padding: .75rem 1rem 0
	color: var(--hint-color)
	font-size: .875rem

.toolbar
	display: flex
	flex-wrap: wrap
	align-items: center
	gap: .6rem 1.2rem
	padding: .8rem 1rem
	border-bottom: 1px solid var(--frost-border-color)

.search
	position: relative
	flex: 1 1 17rem

.search input
	box-sizing: border-box
	width: 100%
	min-height: 2.5rem
	padding: .4rem 2.25rem .4rem .75rem
	color: var(--text-color)
	background: var(--input-background-color, var(--box-background-color))
	border: 1px solid var(--input-border-color)
	border-radius: var(--border-radius)
	font: inherit
	font-size: .84rem

	&::placeholder
		color: var(--hint-color)
		opacity: 1

	&::-webkit-search-cancel-button
		display: none

button
	background: transparent
	color: var(--text-color)
	border: 1px solid transparent
	border-radius: var(--border-radius)
	font: inherit
	cursor: pointer

	&:hover
		background: var(--box-background-color)

.clear
	position: absolute
	inset: .25rem .25rem .25rem auto
	width: 2rem
	font-size: 1.2rem

.filters
	display: flex
	flex-wrap: wrap
	gap: .125rem
	font-size: .8rem

	button
		padding: .45rem .6rem

		&[aria-pressed='true']
			background: var(--accent-soft)
			border-color: var(--frost-border-color)
			font-weight: 650

			@media (forced-colors: active)
				border-color: Highlight

		@media (pointer: coarse)
			min-height: var(--sl-touch-target, 2.75rem)

:is(button, input, summary):focus-visible
	outline: var(--sl-focus-ring)
	outline-offset: 2px

table
	width: 100%
	table-layout: fixed
	border-collapse: collapse
	text-align: start
	font-size: .84rem
	line-height: 1.45

.property-column
	width: 26%

.default-column
	width: 22%

.variables col:first-child
	width: 36%

.variables col:last-child
	width: 29%

th, td
	padding: .68rem clamp(.5rem, 1.5vw, 1rem)
	text-align: start
	vertical-align: top
	overflow-wrap: anywhere
	border-bottom: 1px solid var(--frost-border-color)

thead th
	padding-block: .52rem
	color: var(--hint-color)
	font-size: .75rem
	font-weight: 650
	background: var(--box-background-color)

.member
	color: light-dark(#214d78, #91c7fa)
	font-weight: 650

.markers
	display: flex
	flex-wrap: wrap
	gap: .25rem
	margin-top: .25rem

.marker
	padding: .125rem .35rem
	border-radius: .25rem
	background: var(--box-background-color)
	color: var(--text-color)
	font-size: .71rem
	font-weight: 550

	&.required
		background: var(--accent-soft)

.signature
	white-space: pre-wrap
	tab-size: 2
	overflow-wrap: anywhere

.default
	color: light-dark(#205a44, #9adaba)

.muted, .unset, .description
	color: var(--hint-color)

.description
	margin-top: .3rem
	font-size: .82rem
	white-space: pre-line

.state, .note
	padding: .85rem 1rem
	color: var(--hint-color)
	font-size: .88rem

.note
	display: flex
	flex-wrap: wrap
	gap: .3rem .6rem
	border-bottom: 1px solid var(--frost-border-color)
	overflow-wrap: anywhere

details
	border-bottom: 1px solid var(--frost-border-color)

summary
	cursor: pointer
	padding: .75rem 1rem
	font-size: .86rem
	font-weight: 570

	&:focus-visible
		outline-offset: -3px

summary .muted
	margin-inline-start: .25rem
	font-size: .8em

.checklist
	margin: 0
	padding: 0 1.25rem 1rem 2.15rem
	font-size: .875rem
	line-height: 1.55

	li + li
		margin-block-start: .45rem

.method-block, .type-block
	padding: 1rem

h3
	margin: 0 0 .4rem
	font-size: .95rem

.method-block > p
	font-size: .84rem

.method-block ul
	margin: .65rem 0 0
	padding: 0
	list-style: none

.method-block li, .type-block details
	margin-top: .4rem
	border: 1px solid var(--frost-border-color)
	border-radius: var(--border-radius)
	background: var(--box-background-color)
	font-size: .84rem

.method-block li
	padding: .65rem .85rem

pre
	margin: 0
	padding: .2rem .85rem .85rem
	white-space: pre-wrap
	overflow-wrap: anywhere
	tab-size: 2
	line-height: 1.5

.visually-hidden
	position: absolute
	width: 1px
	height: 1px
	padding: 0
	overflow: hidden
	clip-path: inset(50%)
	white-space: nowrap

@media (forced-colors: active)
	.member, .default
		color: inherit
</style>

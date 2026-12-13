<script lang="ts">
	import Showcase from '#lib/Showcase.svelte';
	import SampleSections from '#lib/SampleSections.svelte';
	import { Button, Card, Tabs, Expander, Island } from '@alis-is/starlight';
	let tab = $state<string>('overview');
</script>

<div class="demo-page">
	<h1>Layout</h1>
	<Showcase id="containers" title="Containers" names={['Card', 'Tabs', 'Expander', 'Island']}>
		<Card title="A card">
			<p style="margin: 0">Cards group related content with a header, body and footer.</p>
			{#snippet footer()}
				<Button label="Show details" onclick={() => (tab = 'details')} --button-width="auto" />
			{/snippet}
		</Card>

		<div style="margin-top: var(--spacing)">
			<Tabs
				label="Card views"
				tabs={[
					{ label: 'Overview', value: 'overview' },
					{ label: 'Details', value: 'details' },
					{ label: 'Disabled', value: 'nope', disabled: true }
				]}
				bind:value={tab}
			>
				{#snippet panel({ value })}
					<p style="margin: 0">Active tab: <b>{value}</b></p>
				{/snippet}
			</Tabs>
		</div>

		<div style="margin-top: var(--spacing)">
			<Expander title="Expander header">
				<p>Hidden content revealed on expand.</p>
			</Expander>
		</div>

		<div class="row" style="margin-top: var(--spacing); gap: var(--spacing)">
			<Island>
				{#snippet icon()}✦{/snippet}
				<span>Quick actions</span>
			</Island>
			<Island isOpen>
				{#snippet icon()}✦{/snippet}
				<span>Expanded island</span>
			</Island>
		</div>
	</Showcase>
	<Showcase id="density" title="Density" names={['Toggle', 'Input']} demo="Density" height={20} />
	<Showcase
		id="navigation"
		title="Navigation & display"
		names={['Breadcrumbs', 'Separator', 'Avatar']}
		demo="Display"
	/>
	<SampleSections
		names={['SplitPane', 'ScrollArea', 'Icon', 'ExpandingContainer', 'Accordion', 'Stepper']}
	/>
</div>

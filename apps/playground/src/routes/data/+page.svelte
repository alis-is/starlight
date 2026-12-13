<script lang="ts">
	import Showcase from '#lib/Showcase.svelte';
	import SampleSections from '#lib/SampleSections.svelte';
	import { List } from '@alis-is/starlight';
	let todos = $state(['Write docs', 'Ship v0.1', 'Star the repo']);
</script>

<div class="demo-page">
	<h1>Data</h1>
	<Showcase id="list" title="List" names={['List']}>
		<div class="boxed">
			<List
				bind:items={todos}
				addable
				onadd={(t) => (todos = [...todos, t])}
				onremove={(_, i) => (todos = todos.filter((_, j) => j !== i))}
				searchPlaceholder="Filter todos…"
				addPlaceholder="New todo…"
			/>
		</div>
		<p class="result">Items · <span data-testid="todo-count">{todos.length}</span></p>
	</Showcase>
	<Showcase id="grid" title="DataGrid" names={['DataGrid']} demo="Grid" height={23} />
	<Showcase id="empty-state" title="Empty state" names={['EmptyState']} demo="Empty" height={15} />
	<Showcase id="pagination" title="Pagination" names={['Pagination']} demo="Pages" height={6} />
	<SampleSections names={['Stat', 'Timeline', 'EditableGrid']} />
</div>

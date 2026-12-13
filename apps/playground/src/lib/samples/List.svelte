<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { List } from '@alis-is/starlight';

	let groceries = $state(['Coffee', 'Oats', 'Apples']);
</script>

<List
	items={groceries}
	addable
	searchPlaceholder="Search groceries…"
	addPlaceholder="Add a grocery item…"
	onadd={(item) => (groceries = [...groceries, item])}
	onremove={(_, index) => (groceries = groceries.filter((_, position) => position !== index))}
/>

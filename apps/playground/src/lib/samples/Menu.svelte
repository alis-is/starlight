<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Menu, type MenuItem } from '@alis-is/starlight';

	const options: MenuItem<string>[] = [
		{ label: 'Name A–Z', value: 'ascending' },
		{ label: 'Name Z–A', value: 'descending' }
	];
	const projects = ['Garden plan', 'Kitchen remodel', 'Reading list'];
	let order = $state(options[0]);
	const sorted = $derived(order.value === 'ascending' ? projects : [...projects].reverse());
</script>

<div class="projects">
	<Menu items={options} selectedItem={order} onselect={(item) => (order = item)}>
		{#snippet menuButtonContent()}Sort by {order.label} ▾{/snippet}
	</Menu>
	<ul aria-label="Projects">
		{#each sorted as project (project)}
			<li>{project}</li>
		{/each}
	</ul>
</div>

<style>
	.projects {
		--button-width: auto;
	}

	ul {
		margin: 0.5rem 0 0;
		padding-inline-start: 1.5rem;
	}
</style>

<script lang="ts">
	import { groups } from '#lib/catalog.ts';
	import SampleSections from '#lib/SampleSections.svelte';
</script>

<div class="demo-page">
	<h1>Actions</h1>
	<SampleSections names={groups['Actions']} />
</div>

<script lang="ts">
	import NativeFormDemo from '#lib/demos/NativeFormDemo.svelte';
	import Showcase from '#lib/Showcase.svelte';
	import { groups } from '#lib/catalog.ts';
	import SampleSections from '#lib/SampleSections.svelte';
</script>

<div class="demo-page">
	<h1>Advanced forms</h1>
	<Showcase id="native" title="Native forms" names={['Radio', 'NumberInput', 'PinInput']}>
		<NativeFormDemo />
	</Showcase>
	<SampleSections names={groups['Advanced forms']} />
</div>

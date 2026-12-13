<script lang="ts">
	import { Form, FormField, List, TagInput } from '@alis-is/starlight';

	let { component }: { component: 'List' | 'TagInput' } = $props();
</script>

<Form serverErrors={{ supplies: 'Add at least one supply.' }}>
	<FormField name="supplies">
		{#if component === 'List'}
			<List items={['Notebook']} addable onremove={() => {}} />
		{:else}
			<TagInput name="supplies" label="Supplies" />
		{/if}
	</FormField>
</Form>

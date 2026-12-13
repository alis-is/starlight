<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, TagInput } from '@alis-is/starlight';

	const formId = $props.id();
	const helpId = `${formId}-help`;
	const defaults = ['Accessibility', 'Design systems'];
	let topics = $state([...defaults]);
	let saved = $state('');

	function save(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		saved = new FormData(event.currentTarget).getAll('topic').join(', ');
	}
</script>

<div class="topic-editor">
	<TagInput
		label="Topics"
		placeholder="Add a topic"
		aria-describedby={helpId}
		name="topic"
		form={formId}
		bind:values={topics}
		defaultValues={defaults}
		required
	/>
	<p id={helpId}>Separate topics with commas or Enter. Select a topic to edit it.</p>
	<form id={formId} onsubmit={save}>
		<Button label="Save topics" type="submit" --button-width="auto" />
		<Button
			label="Reset topics"
			type="reset"
			variant="secondary"
			--button-width="auto"
			onclick={() => (saved = '')}
		/>
	</form>
	{#if saved}
		<output>Saved topics: {saved}</output>
	{/if}
</div>

<style>
	.topic-editor {
		display: grid;
		gap: 0.75rem;
		min-width: 0;
	}

	form {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	p,
	output {
		margin: 0;
		color: var(--hint-color);
		font-size: 0.875em;
	}
</style>

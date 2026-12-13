<script lang="ts">
	import { Button, Select, type SelectItem } from '@alis-is/starlight';

	const tools: SelectItem<string>[] = [
		{ label: 'Figma', value: 'figma', group: 'Design' },
		{ label: 'GitHub', value: 'github', group: 'Engineering' },
		{ label: 'Penpot', value: 'penpot', group: 'Design' },
		{ label: 'Linear', value: 'linear', group: 'Engineering', disabled: true },
		{ label: 'Slack', value: 'slack' },
		{ label: 'Research archive', value: 'archive' },
		{
			label: 'InternationalizationAndAccessibilityResearchArchiveForCrossFunctionalTeams',
			value: 'archive'
		}
	];
	let selectedTools = $state<SelectItem<string>[]>([tools[0]]);

	const topics: SelectItem<string>[] = [
		{ label: 'Accessibility', value: 'accessibility', group: 'Design' },
		{ label: 'Typography', value: 'typography', group: 'Design', disabled: true },
		{ label: 'Testing', value: 'testing', group: 'Engineering' },
		{ label: 'Documentation', value: 'documentation' }
	];
	let selectedTopics = $state<SelectItem<string>[]>([]);
	const formats: SelectItem<string>[] = [
		{ label: 'Markdown', value: 'markdown' },
		{ label: 'Plain text', value: 'text' }
	];
	const workspace: SelectItem<string> = { label: 'Design team', value: 'design' };
	let submitted = $state('');

	function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		submitted = new URLSearchParams(
			Array.from(new FormData(event.currentTarget), ([key, value]) => [key, String(value)])
		).toString();
	}
</script>

<div class="stack">
	<form
		id="selection-form"
		class="field-grid"
		aria-labelledby="selection-heading"
		onsubmit={submit}
		onreset={() => (submitted = '')}
	>
		<Select
			label="Tools"
			name="tool"
			placeholder="Choose tools"
			options={tools}
			multiple
			searchable
			bind:values={selectedTools}
		/>
		<Select label="Format" name="format" options={formats} selectedItemIndex={0} />
		<Select label="Workspace" name="workspace" options={[workspace]} value={workspace} disabled />
	</form>
	<Select
		label="Topics"
		name="topic"
		form="selection-form"
		placeholder="Choose topics"
		options={topics}
		multiple
		bind:values={selectedTopics}
	/>
	<div class="row">
		<Button label="Submit selection" type="submit" form="selection-form" />
		<Button label="Reset selection" type="reset" form="selection-form" variant="secondary" />
	</div>
	<p class="result">
		Submitted fields · <span data-testid="selection-data">{submitted || '—'}</span>
	</p>
</div>

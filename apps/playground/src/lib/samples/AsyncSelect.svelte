<script lang="ts">
	import '@alis-is/starlight/core.sass';
	import { Button, Select, type SelectItem } from '@alis-is/starlight';

	const directory: SelectItem<string>[] = [
		{ label: 'Atlas Web', value: 'atlas', group: 'Active projects' },
		{ label: 'Atlas Migration', value: 'migration', group: 'Active projects', disabled: true },
		{ label: 'Atlas Mobile', value: 'atlas', group: 'Active projects' },
		{ label: 'Zephyr Research', value: 'zephyr', group: 'Active projects' },
		...Array.from({ length: 2000 }, (_, index) => {
			const id = String(index + 1).padStart(4, '0');
			return { label: `Project ${id}`, value: `project-${id}`, group: 'Directory' };
		})
	];
	const newProject = { label: 'Atlas Desktop', value: 'desktop', group: 'Active projects' };

	let interrupted = false;
	let directoryVersion = $state(0);

	// Broad searches simulate a slower server response that cannot be interrupted.
	async function loadOptions(query: string) {
		const projects = directoryVersion ? [newProject, ...directory] : directory;
		await new Promise((resolve) => setTimeout(resolve, query.length === 1 ? 800 : 250));
		if (!interrupted && query.toLowerCase() === 'offline') {
			interrupted = true;
			throw new Error('Temporary service interruption');
		}
		return projects.filter(({ label }) => label.toLowerCase().includes(query.toLowerCase()));
	}

	let projects = $state<SelectItem<string>[]>([]);
	let saved = $state('');

	function save(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		saved = new FormData(event.currentTarget).getAll('project').join(', ');
	}
</script>

<div class="project-picker">
	<Select
		label="Projects"
		placeholder="Choose projects"
		{loadOptions}
		cacheSize={3}
		cacheTTL={10_000}
		cacheKey={directoryVersion}
		multiple
		creatable
		bind:values={projects}
		name="project"
		form="project-directory"
	/>
	<p>Search the directory or create a project. Search results are cached for 10 seconds.</p>
	<form id="project-directory" onsubmit={save}>
		<Button type="submit" label="Save projects" />
		<Button type="reset" label="Reset projects" variant="secondary" onclick={() => (saved = '')} />
		<Button
			type="button"
			label="Refresh directory"
			variant="secondary"
			onclick={() => (directoryVersion += 1)}
		/>
	</form>
	{#if directoryVersion}<p>Directory refreshed. Search for Atlas Desktop.</p>{/if}
	<p role="status">{saved ? `Saved projects: ${saved}` : ''}</p>
</div>

<style>
	.project-picker {
		display: grid;
		gap: 0.75rem;
		width: 100%;
		min-width: 0;
	}

	form {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	p {
		margin: 0;
		color: var(--hint-color);
	}

	p:empty {
		display: none;
	}
</style>

import { createRawSnippet, mount, tick } from 'svelte';
import {
	CustomDialog,
	Drawer,
	FileDialog,
	Overlay,
	ProgressDialog,
	PromptDialog,
	SelectDialog
} from '@alis-is/starlight';
import Star from '@alis-is/starlight/la/icons/star.svelte';

const body = createRawSnippet(() => ({
	render: () => '<p>Changes apply to this project.</p>'
}));

async function rejectSubmission() {
	throw new Error('The project service is unavailable.');
}

export async function mountCases(name: string, target: HTMLElement) {
	switch (name) {
		case 'CustomDialog':
			mount(CustomDialog, {
				target,
				props: {
					open: true,
					title: 'Edit project settings',
					message: 'Review the settings before saving.',
					dirty: true,
					children: body,
					onsubmit: rejectSubmission
				}
			});
			break;
		case 'Drawer':
			mount(Drawer, {
				target,
				props: { open: true, title: 'Edit project filters', dirty: true, children: body }
			});
			break;
		case 'FileDialog': {
			const dialog = mount(FileDialog, { target });
			void dialog
				.prompt({
					title: 'Attach a report',
					message: 'Choose a report to attach to the project.',
					confirmText: 'Attach',
					onsubmit: rejectSubmission
				})
				.catch(() => undefined);
			break;
		}
		case 'Overlay':
			mount(Overlay, {
				target,
				props: { open: true, 'aria-label': 'Edit project details', dirty: true, children: body }
			});
			break;
		case 'ProgressDialog': {
			const dialog = mount(ProgressDialog, { target });
			dialog.show({
				title: 'Export project',
				message: 'Collecting observations',
				progress: 40,
				hint: 'The export continues in this window.'
			});
			break;
		}
		case 'PromptDialog': {
			const dialog = mount(PromptDialog, { target });
			void dialog
				.prompt({ title: 'Rename project', message: 'Enter a new project name.' })
				.catch(() => undefined);
			break;
		}
		case 'SelectDialog': {
			const dialog = mount(SelectDialog, { target });
			void dialog
				.prompt({
					title: 'Choose a planet',
					message: 'Select a destination for the observation.',
					options: [
						{ label: 'Earth', value: 'earth', icon: Star },
						{ label: 'Mars', value: 'mars', disabled: true },
						...Array.from({ length: 100 }, (_, i) => ({
							label: 'Planet ' + i,
							value: 'planet-' + i
						}))
					],
					onsubmit: rejectSubmission
				})
				.catch(() => undefined);
			break;
		}
		case 'TerminalDialog': {
			const { default: TerminalDialog } =
				await import('@alis-is/starlight/dialogs/Terminal.svelte');
			const dialog = mount(TerminalDialog, { target });
			void dialog.show({ title: 'Build log' });
			break;
		}
	}
	await tick();
}

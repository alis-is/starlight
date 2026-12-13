import { createRawSnippet, mount, tick } from 'svelte';
import {
	Alert,
	Badge,
	Card,
	CopyButton,
	ExpandingContainer,
	ExpandingContainerDirection,
	Island,
	Separator,
	Stat,
	Timeline,
	Toaster,
	Tooltip,
	toast
} from '@alis-is/starlight';

function text(label: string) {
	return createRawSnippet(() => ({ render: () => `<span>${label}</span>` }));
}

export async function mountCases(name: string, target: HTMLElement) {
	switch (name) {
		case 'Alert':
			for (const [variant, title] of [
				['info', 'Update available'],
				['success', 'Changes saved'],
				['warning', 'Connection interrupted'],
				['error', 'Unable to save']
			] as const) {
				mount(Alert, {
					target,
					props: { variant, title, dismissible: true, children: text('Review the details.') }
				});
			}
			break;
		case 'Badge':
			for (const [variant, label] of [
				['default', 'Draft'],
				['accent', 'In review'],
				['success', 'Approved'],
				['warning', 'On hold'],
				['error', 'Rejected']
			] as const) {
				mount(Badge, { target, props: { variant, children: text(label) } });
				mount(Badge, { target, props: { variant, outline: true, children: text(label) } });
			}
			break;
		case 'Card':
			mount(Card, {
				target,
				props: {
					title: 'Order summary',
					children: text('One notebook'),
					footer: text('Shipping included')
				}
			});
			break;
		case 'CopyButton':
			mount(CopyButton, { target, props: { value: 'Sample', disabled: true } });
			mount(CopyButton, {
				target,
				props: { value: 'REF-102', label: 'Copy reference', variant: 'primary' }
			});
			mount(CopyButton, {
				target,
				props: { value: 'ERR-502', label: 'Copy error code', variant: 'destructive' }
			});
			mount(CopyButton, {
				target,
				props: { value: 'REF-103', label: 'Copy ID', iconOnly: true }
			});
			break;
		case 'ExpandingContainer':
			for (const isOpen of [false, true]) {
				mount(ExpandingContainer, {
					target,
					props: {
						isOpen,
						direction: ExpandingContainerDirection.horizontal,
						children: text('Shipping details')
					}
				});
			}
			break;
		case 'Island':
			mount(Island, { target, props: { children: text('Editing tools') } });
			break;
		case 'Separator':
			mount(Separator, { target, props: { children: text('Older updates') } });
			break;
		case 'Stat':
			mount(Stat, {
				target,
				props: {
					label: 'Requests served',
					value: 145,
					trend: { direction: 'down', tone: 'negative', label: '8% fewer this week' }
				}
			});
			break;
		case 'Terminal': {
			const { default: Terminal } = await import('@alis-is/starlight/components/Terminal.svelte');
			mount(Terminal, { target }).write('Build log ready\n');
			break;
		}
		case 'Timeline':
			mount(Timeline, {
				target,
				props: {
					items: [
						{ id: 'snapshot', title: 'Snapshot' },
						{ id: 'failure', title: 'Export failed', status: 'error' }
					]
				}
			});
			break;
		case 'Toaster':
			mount(Toaster, { target, props: { showProgress: true } });
			toast.error('Unable to save', { duration: 30000 });
			toast.success('Draft restored', { duration: 30000 });
			toast.warning('Connection interrupted', {
				duration: 30000,
				action: { label: 'Retry connection', onclick: () => {} }
			});
			break;
		case 'Tooltip':
			mount(Tooltip, {
				target,
				props: { text: 'Updated every hour', children: text('Update schedule') }
			});
			break;
	}
	await tick();
}

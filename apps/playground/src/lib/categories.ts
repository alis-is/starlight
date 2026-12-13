import { resolve } from '$app/paths';
import {
	EditIcon,
	TableIcon,
	BellIcon,
	ThLargeIcon,
	WindowRestoreIcon,
	TerminalIcon
} from '@alis-is/starlight/la';
import Calendar from '@alis-is/starlight/la/icons/calendar-alt-solid.svelte';
import Sliders from '@alis-is/starlight/la/icons/sliders-h-solid.svelte';
import Pointer from '@alis-is/starlight/la/icons/mouse-pointer-solid.svelte';
import Compass from '@alis-is/starlight/la/icons/compass-solid.svelte';
import Layers from '@alis-is/starlight/la/icons/layer-group-solid.svelte';

// Resolve relative static-site links in the context of the current route.
export function categories() {
	return [
		{
			label: 'Forms',
			path: resolve('/forms'),
			icon: EditIcon,
			desc: 'Inputs, selection and validation'
		},
		{
			label: 'Advanced forms',
			path: resolve('/advanced-forms'),
			icon: Sliders,
			desc: 'Tags, uploads and specialized fields'
		},
		{
			label: 'Dates and times',
			path: resolve('/dates'),
			icon: Calendar,
			desc: 'Calendars, pickers and ranges'
		},
		{
			label: 'Actions',
			path: resolve('/actions'),
			icon: Pointer,
			desc: 'Button groups and contextual actions'
		},
		{ label: 'Data', path: resolve('/data'), icon: TableIcon, desc: 'Lists, grids and pagination' },
		{
			label: 'Feedback',
			path: resolve('/feedback'),
			icon: BellIcon,
			desc: 'Alerts, progress and toasts'
		},
		{
			label: 'Layout',
			path: resolve('/layout'),
			icon: ThLargeIcon,
			desc: 'Cards, panels and containers'
		},
		{
			label: 'Navigation',
			path: resolve('/navigation'),
			icon: Compass,
			desc: 'Menus, tabs and command palettes'
		},
		{
			label: 'Overlays',
			path: resolve('/overlays'),
			icon: WindowRestoreIcon,
			desc: 'Dialogs, drawers and prompts'
		},
		{
			label: 'Terminal',
			path: resolve('/terminal'),
			icon: TerminalIcon,
			desc: 'Interactive terminal and build logs'
		},
		{
			label: 'Workflows',
			path: resolve('/workflows'),
			icon: Layers,
			desc: 'Bookings, settings and dashboards'
		}
	];
}

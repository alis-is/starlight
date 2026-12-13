import { mount, tick } from 'svelte';
import {
	Combobox,
	Menu,
	NavHamburgerIcon,
	NavMenu,
	NavMenuItem,
	Select,
	SplitButton
} from '@alis-is/starlight';
import Star from '@alis-is/starlight/la/icons/star.svelte';

const items = [
	{ label: 'Notebook', value: 'notebook', icon: Star },
	{ label: 'Folder', value: 'folder', icon: Star }
];

async function loadOptions(query: string) {
	if (query === 'offline') throw new Error('Supplies are unavailable');
	return items.filter(({ label }) => label.toLowerCase().includes(query.toLowerCase()));
}

export async function mountCases(name: string, target: HTMLElement) {
	if (name === 'Menu') {
		mount(Menu, {
			target,
			props: { searchLabel: 'Search supplies', loadOptions, virtual: true }
		});
	}
	if (name === 'Select') {
		mount(Select, {
			target,
			props: { label: 'Supplies', searchable: true, loadOptions, virtual: true }
		});
	}
	if (name === 'Combobox') {
		mount(Combobox, {
			target,
			props: { label: 'Find supplies', loadOptions }
		});
	}
	if (name === 'SplitButton') {
		mount(SplitButton, {
			target,
			props: { label: 'Add supply', menuLabel: 'Add options', items }
		});
	}
	if (name === 'NavMenu') {
		mount(NavMenu, {
			target,
			props: {
				title: 'Supplies',
				currentPath: '/library',
				items: [
					{ label: 'Library', path: '/library', icon: Star },
					{ label: 'Orders', path: '/orders', icon: Star, disabled: true }
				]
			}
		});
	}
	if (name === 'NavMenuItem') {
		mount(NavMenuItem, { target, props: { label: 'Library', icon: Star, isActive: true } });
	}
	if (name === 'NavHamburgerIcon') mount(NavHamburgerIcon, { target });
	await tick();
}

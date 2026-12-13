import type { Component } from 'svelte';

export const variants = ['primary', 'secondary', 'ghost', 'destructive'] as const;
const planets = ['Venus', 'Earth', 'Mars', 'Jupiter'].map((label) => ({ label, value: label }));
export const defaults = () => ({
	Button: {
		label: 'Save changes',
		style: '--button-width: auto',
		variant: 'primary' as (typeof variants)[number],
		loading: false,
		failure: false,
		success: false,
		disabled: false
	},
	Input: {
		label: 'Project',
		prefix: '',
		suffix: '',
		characterCount: false,
		maxlength: 60,
		placeholder: 'Project name',
		clearable: true,
		success: false,
		disabled: false
	},
	Password: {
		type: 'password' as const,
		label: 'Password',
		placeholder: 'Enter a password',
		autocomplete: 'new-password',
		passwordToggle: true,
		passwordStrength: true,
		disabled: false
	},
	Select: { label: 'Planet', options: planets, searchable: true, disabled: false },
	Spinner: { variant: 'star' as 'ring' | 'star', size: 32 },
	EmptyState: { title: 'No projects yet', description: 'Create a project to get started.' }
});

export type ExampleProperties = ReturnType<typeof defaults>;

const components: {
	[Name in keyof ExampleProperties]: () => Promise<{ default: Component<ExampleProperties[Name]> }>;
} = {
	Button: () => import('@alis-is/starlight/components/Button.svelte'),
	Input: () => import('@alis-is/starlight/components/Input.svelte'),
	Password: () => import('@alis-is/starlight/components/Input.svelte'),
	Select: () => import('@alis-is/starlight/components/Select.svelte'),
	Spinner: () => import('@alis-is/starlight/components/Spinner.svelte'),
	EmptyState: () => import('@alis-is/starlight/components/EmptyState.svelte')
};

export async function loadEssential<Name extends keyof ExampleProperties>(name: Name) {
	return (await components[name]()).default;
}

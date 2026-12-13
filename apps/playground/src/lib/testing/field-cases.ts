import { mount, tick } from 'svelte';
import {
	Calendar,
	ColorPicker,
	FileInput,
	Input,
	NumberInput,
	PinInput,
	Toggle
} from '@alis-is/starlight';

export async function mountCases(name: string, target: HTMLElement) {
	if (name === 'FileInput') {
		mount(FileInput, {
			target,
			props: {
				label: 'Upload a receipt',
				previews: true,
				async upload(file) {
					await file.arrayBuffer();
				}
			}
		});
	}
	if (name === 'Input') {
		mount(Input, {
			target,
			props: { label: 'New password', type: 'password', value: 'Sample42', passwordStrength: true }
		});
	}
	if (name === 'NumberInput') {
		mount(NumberInput, {
			target,
			props: { id: 'audit-quantity', label: 'Quantity', placeholder: 'Enter a quantity' }
		});
	}
	if (name === 'PinInput') {
		mount(PinInput, { target, props: { label: 'Choose a security code', value: '123456' } });
	}
	if (name === 'Calendar') {
		mount(Calendar, {
			target,
			props: { value: '2026-06-15', invalid: true, hint: 'Choose a different date.' }
		});
	}
	if (name === 'ColorPicker') {
		mount(ColorPicker, { target, props: { label: 'Accent color' } });
	}
	if (name === 'Toggle') {
		mount(Toggle, { target, props: { label: 'Enable notifications', role: 'switch' } });
	}
	await tick();
}

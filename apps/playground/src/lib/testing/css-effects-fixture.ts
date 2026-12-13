import { createRawSnippet, mount, tick, type Component } from 'svelte';
import {
	Accordion,
	Button,
	CheckBox,
	ColorPicker,
	Combobox,
	ConfirmDialog,
	DataGrid,
	DatePicker,
	DateRangePicker,
	DateTimePicker,
	FileInput,
	Icon,
	Input,
	NavMenuItem,
	NumberInput,
	PinInput,
	Radio,
	RadioGroup,
	RangeSlider,
	Select,
	Slider,
	Spinner,
	Stepper,
	Tabs,
	TagInput,
	Textarea,
	TimePicker,
	TimeRangePicker,
	Toggle,
	TreeView
} from '@alis-is/starlight';
import InvalidCollection from './InvalidCollection.svelte';
import Star from '@alis-is/starlight/la/icons/star.svelte';

const validationFields = {
	ColorPicker,
	DatePicker,
	DateRangePicker,
	DateTimePicker,
	FileInput,
	Input,
	NumberInput,
	PinInput,
	RangeSlider,
	Textarea,
	TimePicker,
	TimeRangePicker
};
const disabledFields = { Combobox, NavMenuItem, Select, Slider, TagInput, Toggle };

// The catalog samples don't exercise all public props or keep all values free
// of example-specific overrides. These fixtures mount the same exported components.
export async function mountCssFixture(name: string, target: HTMLElement) {
	const glyph = createRawSnippet(() => ({ render: () => '<span aria-hidden="true">+</span>' }));
	const options = [
		{ label: 'Enabled', value: 'enabled' },
		{ label: 'Disabled', value: 'disabled', disabled: true }
	];
	const field = validationFields[name as keyof typeof validationFields] as
		Component<{ label: string; invalid?: boolean; disabled?: boolean; hint?: string }> | undefined;
	if (field) {
		mount(field, {
			target,
			props: { label: 'Invalid value', invalid: true, hint: 'Check the value.' }
		});
		mount(field, { target, props: { label: 'Disabled field', disabled: true } });
	}
	const disabled = disabledFields[name as keyof typeof disabledFields] as
		Component<{ label: string; disabled: boolean }> | undefined;
	if (disabled) mount(disabled, { target, props: { label: 'Disabled field', disabled: true } });
	if (name === 'Accordion') mount(Accordion, { target, props: { items: options, panel: glyph } });
	if (name === 'Stepper') mount(Stepper, { target, props: { steps: options, interactive: true } });
	if (name === 'Tabs') mount(Tabs, { target, props: { tabs: options } });
	if (name === 'Radio')
		mount(Radio, { target, props: { label: 'Disabled choice', value: 'off', disabled: true } });
	if (name === 'RadioGroup') mount(RadioGroup, { target, props: { options, disabled: true } });
	if (name === 'Button') {
		mount(Button, { target, props: { label: 'Save', iconOnly: true, children: glyph } });
		mount(Button, { target, props: { label: 'Disabled action', disabled: true } });
	}
	if (name === 'CheckBox') {
		mount(CheckBox, { target, props: { label: 'Disabled choice', disabled: true } });
	}
	if (name === 'ConfirmDialog') {
		const dialog = mount(ConfirmDialog, { target });
		void dialog
			.requestConfirmation({
				title: 'Delete project?',
				message: 'Remove this project from your workspace.',
				note: 'Saved exports remain available.',
				destructive: true
			})
			.catch(() => undefined);
	}
	if (name === 'List' || name === 'TagInput')
		mount(InvalidCollection, { target, props: { component: name } });
	if (name === 'DataGrid') {
		mount(DataGrid<{ item: string }>, {
			target,
			props: {
				data: [{ item: 'Notebook' }, { item: 'Folder' }],
				columns: [
					{
						key: 'item',
						label: 'Supplies',
						editable: { validate: (value) => (value ? true : 'Required') }
					}
				],
				columnVisibility: true,
				columnReordering: true,
				oncelledit: () => {},
				selectMode: 'multiple'
			}
		});
	}
	if (name === 'Icon') {
		mount(Icon, { target, props: { icon: Star, onclick: () => {} } });
	}
	if (name === 'Input') {
		mount(Input, {
			target,
			props: {
				label: 'Exposure',
				leading: glyph,
				prefix: '$',
				suffix: 'USD',
				success: true,
				hint: 'Required'
			}
		});
	}
	if (name === 'Spinner') {
		mount(Spinner, { target, props: { variant: 'ring' } });
	}
	if (name === 'TreeView') {
		mount(TreeView, {
			target,
			props: { value: 'src', items: [{ value: 'src', label: 'Source' }] }
		});
	}
	await tick();
}

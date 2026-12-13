import { expect, type Page } from '@playwright/test';
import { visit } from './visit';

export const examples = [
	'Form',
	'ApplicationLayout',
	'ReservationForm',
	'FeedbackStates',
	'Dashboard',
	'FormField',
	'TagInput',
	'ColorPicker',
	'TreeView',
	'CommandPalette',
	'SplitPane',
	'ScrollArea',
	'Timeline',
	'Stat',
	'CopyButton',
	'Calendar',
	'DatePicker',
	'DateRangePicker',
	'TimePicker',
	'TimeRangePicker',
	'DateTimePicker',
	'DateTimeZone',
	'BookingDates',
	'NumberInput',
	'RangeSlider',
	'PinInput',
	'Combobox',
	'AsyncSelect',
	'SegmentedControl',
	'ButtonGroup',
	'SplitButton',
	'Accordion',
	'Stepper',
	'LocaleProvider',
	'Drawer',
	'Popover',
	'ContextMenu'
];

export async function preview(page: Page, name: string) {
	await page.clock.setFixedTime(new Date('2026-06-15T12:00:00Z'));
	await visit(page, '/examples?preview=1&example=' + name);
	await expect(page.getByRole('heading', { name: name + ' preview', exact: true })).toBeAttached();
	const canvas = page.getByTestId('preview');
	await expect(canvas).toBeVisible();
	await expect(canvas.getByText('Loading ' + name + '…', { exact: true })).toBeHidden();
	await expect(canvas.getByText('Couldn’t load ' + name + '.', { exact: true })).toHaveCount(0);
	await page.evaluate(() => document.fonts.ready);
	if (name === 'CommandPalette') {
		await canvas.getByRole('button', { name: 'Open commands' }).press('Enter');
		return page.locator('.sl-command-palette');
	}
	if (name === 'ColorPicker') {
		await canvas.getByRole('textbox', { name: 'Brand color' }).press('Alt+ArrowDown');
		return page.getByRole('dialog', { name: 'Choose color' });
	}
	if (name === 'Drawer') {
		await canvas.getByRole('button', { name: 'Open filters' }).press('Enter');
		return page.locator('.sl-drawer');
	}
	if (name === 'Popover') {
		await canvas.getByRole('button', { name: 'Map layers' }).press('Enter');
		return page.locator('.sl-popover');
	}
	return canvas;
}

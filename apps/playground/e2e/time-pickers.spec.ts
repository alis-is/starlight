import { visit } from './visit';
import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

test('time editing and option keys keep seconds, form validation, and external reset working', async ({
	page
}) => {
	await visit(page, '/examples?example=TimePicker');
	const preview = page.getByTestId('preview');
	const input = preview.getByRole('textbox', { name: 'Reminder time' });
	await expect(input).toHaveValue(/^09:15:30\sAM$/);
	await input.press('Alt+ArrowDown');
	const panel = page.getByRole('dialog', { name: 'Choose time', exact: true });
	const hours = panel.getByRole('listbox', { name: 'Hours' });
	const nine = hours.getByRole('option', { name: '9', exact: true });
	const ten = hours.getByRole('option', { name: '10', exact: true });
	await expect(nine).toBeFocused();
	await nine.press('ArrowDown');
	await expect(ten).toBeFocused();
	await ten.press('Enter');
	await expect(ten).toHaveAttribute('aria-selected', 'true');
	await expect(panel.getByRole('listbox', { name: 'Seconds' })).toBeVisible();
	await expect(panel.getByRole('listbox', { name: 'AM/PM' })).toBeVisible();
	await ten.press('Escape');
	await expect(panel).toBeHidden();
	await expect(input).toBeFocused();
	await expect(input).toHaveValue(/^10:15:30\sAM$/);

	await input.fill('07:05:06 AM');
	await expect(input).toHaveAttribute('aria-invalid', 'true');
	await preview.getByRole('button', { name: 'Save reminder' }).click();
	await expect(preview.getByLabel('Saved reminder')).toBeHidden();
	await expect(preview.getByText('Choose a time within the allowed range')).toBeVisible();
	await input.fill('04:05:06 PM');
	await expect(input).toHaveAttribute('aria-invalid', 'false');
	await expect(preview.getByText('Choose a time within the allowed range')).toBeHidden();
	// Leaving the field clears Firefox's native validation bubble over the buttons.
	await input.press('Tab');
	await preview.getByRole('button', { name: 'Save reminder' }).click();
	await expect(preview.getByLabel('Saved reminder')).toHaveText('16:05:06');
	await preview.getByRole('button', { name: 'Reset reminder' }).click();
	await expect(input).toHaveValue(/^09:15:30\sAM$/);
	await input.clear();
	expect(await input.evaluate((node: HTMLInputElement) => node.validity.valueMissing)).toBe(true);
});

test('localized time segments step by keyboard and the trailing icon follows RTL', async ({
	page
}) => {
	await visit(page, '/examples?example=TimePicker');
	const localized = page.getByTestId('localized-time');
	const input = localized.getByRole('textbox');
	const trigger = localized.getByRole('button', { name: 'Choose time' });
	await expect(input).toHaveValue('٠٩:١٥');
	await input.focus();
	await input.evaluate((node: HTMLInputElement) => node.setSelectionRange(3, 5));
	await input.press('ArrowUp');
	await expect(input).toHaveValue('٠٩:٣٠');
	await expect(input).toHaveJSProperty('selectionStart', 3);
	await input.press('ArrowLeft');
	await expect(input).toHaveJSProperty('selectionStart', 0);
	await input.press('ArrowUp');
	await expect(input).toHaveValue('١٠:٣٠');
	const field = (await input.boundingBox())!;
	const icon = (await trigger.boundingBox())!;
	const label = (await localized.locator('label').boundingBox())!;
	expect(icon.x + icon.width).toBeLessThan(field.x + 1);
	expect(icon.y + icon.height / 2).toBeGreaterThan(label.y + label.height);
	await trigger.click();
	const panel = page.getByRole('dialog', { name: 'Choose time', exact: true });
	await expect(panel.getByRole('listbox', { name: 'Minutes' }).getByRole('option')).toHaveCount(4);
	await panel.getByRole('button', { name: 'Clear' }).click();
	await expect(input).toHaveValue('');
});

test('the date-time picker applies day and time bounds within a shared popup', async ({ page }) => {
	await visit(page, '/examples?example=DateTimePicker');
	const preview = page.getByTestId('preview');
	const input = preview.getByRole('textbox', { name: 'Appointment' });
	await expect(input).toHaveValue('15/04/2026 · 14:30');
	await input.focus();
	await input.evaluate((node: HTMLInputElement) => node.setSelectionRange(0, 2));
	await input.press('ArrowUp');
	await expect(input).toHaveValue('16/04/2026 · 14:30');
	await expect(input).toHaveJSProperty('selectionEnd', 2);
	const trigger = preview.getByRole('button', { name: 'Choose date and time' });
	await trigger.press('Enter');
	const panel = page.getByRole('dialog', { name: 'Choose date and time' });
	await expect(panel.getByRole('button', { name: /17 April 2026/ })).toBeDisabled();
	await panel.getByRole('button', { name: /13 April 2026/ }).click();
	const hours = panel.getByRole('listbox', { name: 'Hours' });
	await expect(hours.getByRole('option', { name: '08', exact: true })).toBeDisabled();
	await hours.getByRole('option', { name: '09', exact: true }).click();
	const minutes = panel.getByRole('listbox', { name: 'Minutes' });
	await expect(minutes.getByRole('option', { name: '29', exact: true })).toBeDisabled();
	await panel.getByRole('button', { name: 'Done' }).click();
	await expect(input).toHaveValue('13/04/2026 · 09:30');
	await expect(trigger).toBeFocused();
	await preview.getByRole('button', { name: 'Book appointment' }).click();
	await expect(preview.getByLabel('Booked appointment')).toHaveText('2026-04-13T09:30');
	await input.fill('17/04/2026 · 14:30');
	await expect(input).toHaveAttribute('aria-invalid', 'true');
	await input.fill('2026-04-19T17:00');
	await preview.getByRole('button', { name: 'Book appointment' }).click();
	await expect(preview.getByLabel('Booked appointment')).toHaveText('2026-04-19T17:00');
});

test('date and time controls fit the sheet at a 320 pixel viewport', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await visit(page, '/examples?example=DateTimePicker&preview=1');
	const input = page.getByRole('textbox', { name: 'Appointment' });
	const trigger = page.getByRole('button', { name: 'Choose date and time' });
	const labelBox = (await page.locator('label', { hasText: 'Appointment' }).boundingBox())!;
	const inputBox = (await input.boundingBox())!;
	const triggerBox = (await trigger.boundingBox())!;
	expect(labelBox.y + labelBox.height).toBeLessThanOrEqual(triggerBox.y + 1);
	expect(
		Math.abs(inputBox.y + inputBox.height / 2 - triggerBox.y - triggerBox.height / 2)
	).toBeLessThan(2);
	await trigger.press('Enter');
	const panel = page.getByRole('dialog', { name: 'Choose date and time' });
	await expect(panel.getByRole('grid')).toBeInViewport();
	await expect(panel.getByRole('listbox', { name: 'Hours' })).toBeVisible();
	expect(await panel.evaluate((node) => node.scrollWidth)).toBeLessThanOrEqual(
		await panel.evaluate((node) => node.clientWidth)
	);
	await panel.getByRole('button', { name: 'Done' }).press('Enter');
	await expect(trigger).toBeFocused();

	await page.locator('html').evaluate((node) => {
		node.dir = 'rtl';
		node.style.fontSize = '150%';
	});
	await expect.poll(() => input.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
	await trigger.press('Enter');
	await expect(panel.getByRole('grid')).toBeInViewport();
	await expect.poll(() => panel.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
});

test('time ranges can cross midnight and submit both endpoints from the mobile sheet', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 800 });
	await visit(page, '/examples?example=TimeRangePicker');
	const preview = page.getByTestId('preview');
	await expect(preview.getByRole('textbox', { name: 'Start time' })).toHaveValue('22:00');
	await expect(preview.getByRole('textbox', { name: 'End time' })).toHaveValue('06:00');
	await expect(preview.getByText('Next day', { exact: true })).toBeVisible();
	await preview.getByRole('button', { name: 'Choose time range' }).press('Enter');
	const panel = page.getByRole('dialog', { name: 'Choose time range' });
	await expect(panel).toBeVisible();
	await panel.getByRole('tab', { name: 'Start time' }).press('ArrowRight');
	await expect(panel.getByRole('tab', { name: 'End time', selected: true })).toBeFocused();
	const hours = panel.getByRole('listbox', { name: 'Hours' });
	await expect(hours.getByRole('option', { name: '09', exact: true })).toBeDisabled();
	await expect(hours.getByRole('option', { name: '03', exact: true })).toBeDisabled();
	await hours.getByRole('option', { name: '07', exact: true }).click();
	await expect(preview.getByRole('textbox', { name: 'End time' })).toHaveValue('06:00');
	await panel.getByRole('button', { name: 'Cancel' }).click();
	await preview.getByRole('button', { name: 'Choose time range' }).press('Enter');
	await hours.getByRole('option', { name: '07', exact: true }).click();
	await panel.getByRole('button', { name: 'Apply' }).click();
	await expect(preview.getByRole('textbox', { name: 'End time' })).toHaveValue('07:00');
	await preview.getByRole('button', { name: 'Save quiet hours' }).click();
	await expect(preview.getByLabel('Saved quiet hours')).toHaveText('22:00 to 07:00');
	await preview.getByRole('textbox', { name: 'End time' }).fill('03:00');
	await expect(preview.getByRole('textbox', { name: 'End time' })).toHaveAttribute(
		'aria-invalid',
		'true'
	);
});

test('zoned date-times restrict skipped times and resolve repeated times in form data', async ({
	page
}) => {
	await page.clock.setFixedTime(new Date('2026-03-08T06:30:00Z'));
	await visit(page, '/examples?example=DateTimeZone');
	const preview = page.getByTestId('preview');
	const input = preview.getByRole('textbox', { name: 'Departure' });
	const trigger = preview.getByRole('button', { name: 'Choose date and time' });
	const panel = page.getByRole('dialog', { name: 'Choose date and time' });
	const zone = panel.getByRole('combobox', { name: 'Time zone' });
	const gapHour = panel
		.getByRole('listbox', { name: 'Hours' })
		.getByRole('option', { name: '02', exact: true });
	const policy = preview.getByRole('combobox', { name: 'Repeated time' });
	const save = preview.getByRole('button', { name: 'Save departure' });
	const saved = preview.getByLabel('Saved departure');
	await expect(input).toHaveValue('08/03/2026 · 01:45');
	await trigger.click();
	await expect(gapHour).toBeDisabled();
	await zone.selectOption('Europe/London');
	await expect(gapHour).toBeEnabled();
	await gapHour.click();
	await panel.getByRole('button', { name: 'Cancel' }).click();
	await expect(input).toHaveValue('08/03/2026 · 01:45');
	await trigger.click();
	await expect(zone).toHaveValue('America/New_York');
	await panel.getByRole('button', { name: 'Now' }).click();
	await expect(input).toHaveValue('08/03/2026 · 01:45');
	await panel.getByRole('button', { name: 'Apply' }).click();
	await expect(input).toHaveValue('08/03/2026 · 01:30');

	await preview.getByRole('button', { name: 'Spring gap' }).click();
	await expect(input).toHaveAttribute('aria-invalid', 'true');
	await preview.getByRole('button', { name: 'Fall overlap' }).click();
	await save.click();
	await expect(saved).toHaveText('2026-11-01T01:30 · America/New_York · 2026-11-01T06:30:00.000Z');
	await policy.selectOption('reject');
	await expect(input).toHaveAttribute('aria-invalid', 'true');
	await policy.selectOption('earlier');
	await save.click();
	await expect(saved).toHaveText('2026-11-01T01:30 · America/New_York · 2026-11-01T05:30:00.000Z');
	await trigger.click();
	await zone.selectOption('Asia/Kathmandu');
	await panel.getByRole('button', { name: 'Apply' }).click();
	await save.click();
	await expect(saved).toHaveText('2026-11-01T01:30 · Asia/Kathmandu · 2026-10-31T19:45:00.000Z');
	await preview.getByRole('button', { name: 'Reset departure' }).click();
	await expect(input).toHaveValue('08/03/2026 · 01:45');
	await trigger.click();
	await expect(zone).toHaveValue('America/New_York');
});

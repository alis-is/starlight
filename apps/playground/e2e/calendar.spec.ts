import { visit } from './visit';
import { expect, test } from '@playwright/test';

test.use({ timezoneId: 'UTC' });

test('standalone calendar navigates weeks, months, and years and resets its form value', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/examples?example=Calendar&preview=1');
	const june = page.getByRole('grid', { name: 'June 2026' });
	const chosen = page.getByRole('status', { name: 'Selected date' });
	const submitted = page.getByRole('status', { name: 'Submitted date' });
	await expect(june.getByRole('gridcell', { selected: true })).toContainText('15');

	await june.getByRole('button', { name: 'Thursday, June 18, 2026' }).press('ArrowRight');
	const unavailable = june.getByRole('button', { name: 'Friday, June 19, 2026' });
	await expect(unavailable).toBeFocused();
	await expect(unavailable).toHaveAttribute('aria-disabled', 'true');
	await unavailable.press('Enter');
	await expect(chosen).toHaveText('2026-06-15');
	await unavailable.press('ArrowRight');
	await page.keyboard.press('PageDown');
	const julyDay = page.getByRole('button', { name: 'Monday, July 20, 2026' });
	await expect(julyDay).toBeFocused();
	await julyDay.press('Enter');
	await page.getByRole('button', { name: 'Save arrival' }).click();
	await expect(submitted).toHaveText('2026-07-20');

	await page.getByRole('button', { name: 'Choose month and year: July 2026' }).click();
	const year = page.getByRole('spinbutton', { name: 'Year' });
	await year.fill('2027');
	await year.press('Enter');
	await expect(page.getByRole('grid', { name: 'July 2027' })).toBeVisible();
	await page.getByRole('combobox', { name: 'Month', exact: true }).selectOption('8');
	await expect(page.getByRole('grid', { name: 'September 2027' })).toBeVisible();
	await page.getByRole('button', { name: 'Reset calendar' }).click();
	await expect(june.getByRole('gridcell', { selected: true })).toContainText('15');
	await expect(chosen).toHaveText('2026-06-15');
});

test('date picker validates manual input and submits ISO dates to an external form', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.clock.setFixedTime(new Date(2026, 5, 15, 12));
	await visit(page, '/examples?example=DatePicker&preview=1');
	const input = page.getByRole('textbox', { name: 'Appointment date' });
	const submit = page.getByRole('button', { name: 'Save appointment' });
	const submitted = page.getByRole('status', { name: 'Submitted appointment' });
	const trigger = page.getByRole('button', { name: 'Choose date' });
	const popup = page.getByRole('dialog', { name: 'Choose date' });
	await expect(input).toHaveValue('06/15/2026');

	await input.fill('2026-06-31');
	await submit.click();
	await expect(input).toHaveAttribute('aria-invalid', 'true');
	await expect(page.getByText('Enter a valid date.')).toBeVisible();
	await expect(submitted).toBeEmpty();
	await input.fill('06/19/2026');
	await submit.click();
	await expect(page.getByText('This date is unavailable.')).toBeVisible();
	await expect(submitted).toBeEmpty();

	await input.fill('2026-07-14');
	await submit.click();
	await expect(submitted).toHaveText('2026-07-14');
	await expect(input).toHaveValue('07/14/2026');
	await input.press('Alt+ArrowDown');
	await expect(popup.getByRole('button', { name: 'Tuesday, July 14, 2026' })).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(popup).toHaveCount(0);
	await expect(input).toBeFocused();

	await trigger.click();
	await popup.getByRole('button', { name: 'Today' }).click();
	await expect(input).toHaveValue('06/15/2026');
	await trigger.click();
	await popup.getByRole('button', { name: 'Clear' }).click();
	await expect(input).toHaveValue('');
	await submit.click();
	await expect(input).toHaveAttribute('aria-invalid', 'true');
	await page.getByRole('button', { name: 'Reset appointment' }).click();
	await expect(input).toHaveValue('06/15/2026');
	await expect(input).toHaveAttribute('aria-invalid', 'false');
});

test('date range displays both months and uses a single-month sheet on small screens', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.clock.setFixedTime(new Date(2026, 5, 15, 12));
	await visit(page, '/examples?example=DateRangePicker&preview=1');
	const trigger = page.getByRole('button', { name: 'Choose date range' });
	const popup = page.getByRole('dialog', { name: 'Choose date range' });
	const start = page.getByRole('textbox', { name: 'Departure date' });
	const end = page.getByRole('textbox', { name: 'Return date' });
	const june = popup.getByRole('grid', { name: 'June 2026' });
	const july = popup.getByRole('grid', { name: 'July 2026' });
	await trigger.click();
	await expect(june.getByRole('gridcell', { selected: true })).toHaveCount(5);
	await expect(july.getByRole('gridcell', { selected: true })).toHaveCount(4);
	await june.getByRole('button', { name: 'Thursday, June 18, 2026' }).click();
	await expect(end).toHaveValue('');
	await july.getByRole('button', { name: 'Thursday, July 2, 2026' }).click();
	await expect(popup).toHaveCount(0);
	await expect(start).toHaveValue('06/18/2026');
	await expect(end).toHaveValue('07/02/2026');
	await page.getByRole('button', { name: 'Save trip' }).click();
	await expect(page.getByRole('status', { name: 'Submitted trip' })).toHaveText(
		'departure=2026-06-18&return=2026-07-02'
	);

	await page.setViewportSize({ width: 360, height: 720 });
	await trigger.click();
	await expect(popup.getByRole('grid')).toHaveCount(1);
	await expect(popup).toBeInViewport();
	await popup.getByRole('button', { name: 'Last 7 days' }).click();
	await expect(start).toHaveValue('06/09/2026');
	await expect(end).toHaveValue('06/15/2026');
	await page.getByRole('button', { name: 'Reset trip' }).click();
	await expect(start).toHaveValue('06/26/2026');
	await expect(end).toHaveValue('07/04/2026');
});

test('resizing an open range calendar preserves focus without resize loops', async ({ page }) => {
	await page.addInitScript(() => {
		window.addEventListener('error', (event) => {
			if (event.message.includes('ResizeObserver'))
				document.documentElement.dataset.resizeError = event.message;
		});
	});
	await visit(page, '/examples?example=DateRangePicker&preview=1');
	await page.getByRole('button', { name: 'Choose date range' }).press('Enter');
	const calendar = page.locator('.calendar.wide');
	const grids = calendar.getByRole('grid');
	await expect(grids).toHaveCount(2);
	await grids.last().locator('button:not([aria-disabled=true])').first().focus();
	for (const width of [440, 580, 460, 560]) {
		await calendar.evaluate((el, width) => (el.style.width = width + 'px'), width);
		await expect(grids).toHaveCount(width < 480 ? 1 : 2);
		await expect(calendar.locator('.calendar-day[tabindex="0"]')).toBeFocused();
	}
	await expect(page.locator('html')).not.toHaveAttribute('data-resize-error');
});

test('calendar navigation and selection respect reduced motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await visit(page, '/examples?example=Calendar&preview=1');
	await page.locator('html').evaluate((element) => {
		element.style.setProperty('--sl-duration', '1200ms');
	});
	const next = page.getByRole('button', { name: 'Next month' });
	const months = page.locator('.calendar-months');
	await next.press('Enter');
	await expect.poll(() => months.evaluate((element) => element.getAnimations().length)).toBe(1);
	const day = page.getByRole('button', { name: 'Wednesday, July 15, 2026' });
	await day.press('Enter');
	await expect
		.poll(() => day.evaluate((element) => element.getAnimations().length))
		.toBeGreaterThan(0);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await next.press('Enter');
	await expect(page.getByRole('grid', { name: 'August 2026' })).toBeVisible();
	await expect.poll(() => months.evaluate((element) => element.getAnimations().length)).toBe(0);
});

test('localized date segments can be selected and stepped while retaining plain text editing', async ({
	page
}) => {
	await visit(page, '/examples?example=BookingDates&preview=1');
	const input = page.getByRole('textbox', { name: 'تاريخ الوصول' });
	await expect(input).toHaveValue('٣١/٠١/٢٠٢٨');
	await input.evaluate((element: HTMLInputElement) => {
		element.focus();
		element.setSelectionRange(0, 2);
	});
	const selected = () =>
		input.evaluate((element: HTMLInputElement) =>
			element.value.slice(element.selectionStart!, element.selectionEnd!)
		);
	await input.press('ArrowRight');
	expect(await selected()).toBe('٠١');
	await input.press('ArrowUp');
	await expect(input).toHaveValue('٢٩/٠٢/٢٠٢٨');
	expect(await selected()).toBe('٠٢');
	await input.press('ArrowRight');
	await input.press('ArrowUp');
	await expect(input).toHaveValue('٢٨/٠٢/٢٠٢٩');
	expect(await selected()).toBe('٢٠٢٩');
	await input.fill('2029-03-10');
	await input.press('Tab');
	await expect(input).toHaveValue('١٠/٠٣/٢٠٢٩');

	const icon = page.getByRole('button', { name: 'Choose date', exact: true });
	const labelBox = (await page.locator('label', { hasText: 'تاريخ الوصول' }).boundingBox())!;
	const inputBox = (await input.boundingBox())!;
	const iconBox = (await icon.boundingBox())!;
	expect(iconBox.x + iconBox.width).toBeLessThan(inputBox.x);
	expect(labelBox.y + labelBox.height).toBeLessThanOrEqual(iconBox.y + 1);
	expect(Math.abs(inputBox.y + inputBox.height / 2 - iconBox.y - iconBox.height / 2)).toBeLessThan(
		2
	);
});

test('single dates stage Today and Clear until Apply, and Cancel or Escape discards a draft', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.clock.setFixedTime(new Date('2026-06-15T12:00:00Z'));
	await visit(page, '/examples?example=BookingDates&preview=1');
	const input = page.getByRole('textbox', { name: 'تاريخ الوصول' });
	const trigger = page.getByRole('button', { name: 'Choose date', exact: true });
	const popup = page.getByRole('dialog', { name: 'Choose date', exact: true });
	await trigger.click();
	await popup.getByRole('button', { name: 'Today' }).click();
	await expect(input).toHaveValue('٣١/٠١/٢٠٢٨');
	await expect(popup.getByRole('gridcell', { selected: true })).toContainText('١٥');
	await popup.getByRole('button', { name: 'Cancel' }).click();
	await expect(trigger).toBeFocused();
	await trigger.click();
	await expect(popup.getByRole('gridcell', { selected: true })).toContainText('٣١');
	await popup.getByRole('button', { name: 'Today' }).click();
	await popup.getByRole('button', { name: 'Apply' }).click();
	await expect(input).toHaveValue('١٥/٠٦/٢٠٢٦');

	await trigger.click();
	await popup.getByRole('button', { name: 'Clear' }).click();
	await expect(input).toHaveValue('١٥/٠٦/٢٠٢٦');
	await page.keyboard.press('Escape');
	await expect(popup).toHaveCount(0);
	await trigger.click();
	await expect(popup.getByRole('gridcell', { selected: true })).toContainText('١٥');
	await popup.getByRole('button', { name: 'Clear' }).click();
	await popup.getByRole('button', { name: 'Apply' }).click();
	await expect(input).toHaveValue('');
});

test('range duration and disabled dates constrain typed, calendar, and preset selections', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.clock.setFixedTime(new Date('2026-06-15T12:00:00Z'));
	await visit(page, '/examples?example=BookingDates&preview=1');
	const start = page.getByRole('textbox', { name: 'Check-in' });
	const end = page.getByRole('textbox', { name: 'Check-out' });
	const save = page.getByRole('button', { name: 'Save dates' });
	const submitted = page.getByRole('status', { name: 'Submitted dates' });
	for (const [value, message] of [
		['2026-06-14', 'Choose at least 3 days.'],
		['2026-06-23', 'Choose no more than 10 days.'],
		['2026-06-20', 'This range includes an unavailable date.']
	]) {
		await end.fill(value);
		await save.click();
		await expect(page.getByText(message, { exact: true })).toBeVisible();
		await expect(submitted).toBeEmpty();
	}
	await end.fill('2026-06-15');

	const trigger = page.getByRole('button', { name: 'Choose date range' });
	const popup = page.getByRole('dialog', { name: 'Choose date range' });
	const june = popup.getByRole('grid', { name: 'June 2026' });
	const apply = popup.getByRole('button', { name: 'Apply' });
	await trigger.click();
	await expect(popup.getByRole('button', { name: 'Today' })).toBeDisabled();
	await expect(popup.getByRole('button', { name: 'Last 30 days' })).toBeDisabled();
	await expect(popup.getByRole('button', { name: 'Last 7 days' })).toBeEnabled();
	await june.getByRole('button', { name: 'Wednesday, June 17, 2026' }).click();
	await expect(apply).toBeDisabled();
	await expect(june.getByRole('button', { name: 'Thursday, June 18, 2026' })).toBeDisabled();
	await expect(june.getByRole('button', { name: 'Saturday, June 20, 2026' })).toBeDisabled();
	const earliestEnd = june.getByRole('button', { name: 'Monday, June 15, 2026' });
	await earliestEnd.hover();
	await expect(earliestEnd.locator('..')).toHaveAttribute('data-range', 'preview');
	await expect(earliestEnd.locator('..')).toHaveAttribute('aria-selected', 'false');
	await earliestEnd.click();
	await expect(start).toHaveValue('06/13/2026');
	await expect(end).toHaveValue('06/15/2026');
	await apply.click();
	await expect(start).toHaveValue('06/15/2026');
	await expect(end).toHaveValue('06/17/2026');
	await save.click();
	await expect(submitted).toHaveText('2026-06-15 – 2026-06-17');

	await trigger.click();
	await popup.getByRole('button', { name: 'Last 7 days' }).click();
	await page.keyboard.press('Escape');
	await expect(popup).toHaveCount(0);
	await expect(start).toHaveValue('06/15/2026');
	await trigger.click();
	await popup.getByRole('button', { name: 'Last 7 days' }).click();
	await apply.click();
	await expect(start).toHaveValue('06/09/2026');
	await expect(end).toHaveValue('06/15/2026');
});

test('open calendars and presets update across midnight and on visibility changes', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.clock.install({ time: new Date('2026-06-30T23:59:00Z') });
	await page.clock.pauseAt(new Date('2026-06-30T23:59:58Z'));
	await visit(page, '/examples?example=DateRangePicker&preview=1');
	const trigger = page.getByRole('button', { name: 'Choose date range' });
	const popup = page.getByRole('dialog', { name: 'Choose date range' });
	await trigger.press('Enter');
	const current = popup.locator('[aria-current="date"]');
	await expect(current).toHaveAttribute('data-date', '2026-06-30');
	await page.clock.runFor(2500);
	await expect(current).toHaveAttribute('data-date', '2026-07-01');
	await popup.getByRole('button', { name: 'Last 7 days' }).press('Enter');
	await expect(page.getByRole('textbox', { name: 'Return date' })).toHaveValue('07/01/2026');

	await trigger.press('Enter');
	await page.clock.setSystemTime(new Date('2026-07-03T12:00:00Z'));
	await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
	await expect(current).toHaveAttribute('data-date', '2026-07-03');
	await popup.getByRole('button', { name: 'Today' }).press('Enter');
	await expect(page.getByRole('textbox', { name: 'Return date' })).toHaveValue('07/03/2026');
});

test('a range cannot cross an unavailable date in either direction when choosing a distant end', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/examples?example=DateRangePicker&preview=1');
	const trigger = page.getByRole('button', { name: 'Choose date range' });
	const popup = page.getByRole('dialog', { name: 'Choose date range' });
	const start = page.getByRole('textbox', { name: 'Departure date' });
	const end = page.getByRole('textbox', { name: 'Return date' });
	const january = popup.getByRole('grid', { name: 'January 2027' });
	const before = january.getByRole('button', { name: 'Thursday, January 14, 2027' });
	const after = january.getByRole('button', { name: 'Saturday, January 16, 2027' });

	async function jumpToJanuary() {
		await popup.getByRole('button', { name: /^Choose month and year/ }).click();
		const year = popup.getByRole('spinbutton', { name: 'Year' });
		await year.fill('2027');
		await year.press('Enter');
		await popup.getByRole('combobox', { name: 'Month', exact: true }).selectOption('0');
	}

	await trigger.click();
	await popup.getByRole('button', { name: 'Friday, June 26, 2026' }).click();
	await jumpToJanuary();
	await expect(before).toBeEnabled();
	await expect(after).toBeDisabled();
	await before.click();
	await expect(end).toHaveValue('01/14/2027');

	await start.fill('2027-12-01');
	await end.clear();
	await trigger.click();
	await jumpToJanuary();
	await expect(before).toBeDisabled();
	await expect(after).toBeEnabled();
	await after.click();
	await expect(start).toHaveValue('01/16/2027');
	await expect(end).toHaveValue('12/01/2027');
});

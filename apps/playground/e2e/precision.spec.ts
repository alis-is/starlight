import { expect, test, type Locator } from '@playwright/test';
import { visit } from './visit';
import { THEMES } from '../src/lib/theme';

async function colors(target: Locator) {
	return target.evaluate((node) => {
		const style = getComputedStyle(node);
		const context = document.createElement('canvas').getContext('2d')!;
		function luminance(value: string) {
			context.fillStyle = value;
			context.fillRect(0, 0, 1, 1);
			const [r, g, b] = Array.from(context.getImageData(0, 0, 1, 1).data, (v) => {
				const c = v / 255;
				return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
			});
			return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
		}
		function contrast(a: number, b: number) {
			return Math.max(a, b) / Math.min(a, b);
		}
		const surface = luminance(style.getPropertyValue('--card-background-color'));
		const fill = luminance(style.backgroundColor);
		const text = luminance(style.color);
		const border = luminance(style.borderTopColor);
		return {
			fill: style.backgroundColor,
			border: style.borderTopColor,
			text: contrast(fill, text),
			outline: Math.min(contrast(surface, border), contrast(fill, border)),
			shadow: style.boxShadow
		};
	});
}

test('action styles, field outlines and icon alignment hold across the four palettes', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/forms');
	await page.evaluate(() => document.fonts.ready);
	const buttons = page.getByTestId('section-buttons');
	const primary = buttons.getByRole('button', { name: 'Primary', exact: true });
	const secondary = buttons.getByRole('button', { name: 'Secondary', exact: true });
	const destructive = buttons.getByRole('button', { name: 'Delete', exact: true });
	const icon = buttons.getByRole('button', { name: 'Edit', exact: true });
	const input = page.getByTestId('section-inputs').locator('.sl-control').first();
	for (const theme of THEMES) {
		await page.evaluate((theme) => {
			document.documentElement.className = theme;
			(document.activeElement as HTMLElement)?.blur();
		}, theme);
		await page.mouse.move(0, 0);
		const normal = await colors(input);
		expect(normal.outline, theme).toBeGreaterThanOrEqual(3);
		await input.hover();
		expect((await colors(input)).border).not.toBe(normal.border);
		await input.locator('input').focus();
		const focus = await colors(input);
		expect(focus.border).not.toBe(normal.border);
		expect(focus.shadow).not.toBe('none');
		expect(focus.text).toBeGreaterThanOrEqual(4.5);
		const rest = await colors(primary);
		const danger = await colors(destructive);
		const neutral = await colors(secondary);
		expect(new Set([rest.fill, danger.fill, neutral.fill]).size).toBe(3);
		for (const action of [primary, destructive, secondary]) {
			const idle = await colors(action);
			expect(idle.text, theme).toBeGreaterThanOrEqual(4.5);
			await action.hover();
			const hover = await colors(action);
			expect(hover.fill).not.toBe(idle.fill);
			expect(hover.text, theme).toBeGreaterThanOrEqual(4.5);
			await page.mouse.down();
			const pressed = await colors(action);
			expect(pressed.fill).not.toBe(hover.fill);
			expect(pressed.shadow).toBe(hover.shadow);
			await page.mouse.up();
		}
		const offset = await icon.evaluate((button) => {
			const a = button.getBoundingClientRect();
			const b = button.querySelector('svg')!.getBoundingClientRect();
			return (
				Math.max(
					Math.abs(a.left + a.right - b.left - b.right),
					Math.abs(a.top + a.bottom - b.top - b.bottom)
				) / 2
			);
		});
		expect(offset).toBeLessThanOrEqual(1);
	}
});

test('pickers mark the focused endpoint only when editing a range', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	for (const example of [
		'TimePicker',
		'DateTimePicker',
		'DatePicker',
		'TimeRangePicker',
		'DateRangePicker'
	]) {
		await visit(page, '/examples?preview=1&example=' + example);
		const picker = page.getByTestId('preview').locator('.sl-picker').first();
		const inputs = picker.getByRole('textbox');
		const first = inputs.first();
		await first.focus();
		await expect(picker, example).not.toHaveCSS('box-shadow', 'none');
		if (example.includes('Range')) {
			await expect(first).not.toHaveCSS('box-shadow', 'none');
			await first.press('Tab');
			await expect(inputs.nth(1)).toBeFocused();
			await expect(inputs.nth(1)).not.toHaveCSS('box-shadow', 'none');
		}
		await expect(first, example).toHaveCSS('box-shadow', 'none');
	}
});

test('navigation, drawers and their menus keep solid surfaces', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/examples?example=Drawer');
	const rail = page.locator('nav.menu-layout').first();
	await page.getByTestId('preview').getByRole('button', { name: 'Open filters' }).press('Enter');
	const drawer = page.getByRole('dialog', { name: 'Observation filters' });
	await drawer.getByRole('button', { name: /^Region/ }).press('Enter');
	for (const theme of THEMES) {
		await page.evaluate((name) => (document.documentElement.className = name), theme);
		for (const panel of [
			rail,
			drawer.locator('.sl-drawer'),
			drawer.locator('.menu-popover.open')
		]) {
			await expect(panel).toHaveCSS('backdrop-filter', 'none');
			await expect(panel).toHaveCSS('background-color', /^rgb\(/);
		}
	}
});

test('composed controls reflow at 400% and with enlarged right-to-left labels', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	for (const example of [
		'Form',
		'ReservationForm',
		'SegmentedControl',
		'TimePicker',
		'DateTimeZone',
		'Slider'
	]) {
		await page.setViewportSize({ width: 1280, height: 960 });
		await visit(page, '/examples?preview=1&example=' + example);
		const preview = page.getByTestId('preview');
		await expect(preview).toBeVisible();
		await page.evaluate(async () => {
			await document.fonts.ready;
			document.documentElement.style.zoom = '4';
		});
		const overflow = () => preview.evaluate((el) => el.scrollWidth - el.clientWidth);
		expect(await overflow(), example + ' zoom').toBeLessThanOrEqual(1);
		await page.setViewportSize({ width: 320, height: 680 });
		await preview.evaluate((el) => {
			const root = document.documentElement;
			root.style.zoom = '1';
			root.style.fontSize = '150%';
			root.dir = 'rtl';
			for (const label of el.querySelectorAll('.sl-field-label,.button-content')) {
				label.textContent = 'تأكيد معلومات الحجز وإرسال الطلب للمراجعة';
			}
		});
		expect(await overflow(), example + ' RTL').toBeLessThanOrEqual(1);
	}
});

test('failed submissions expose one announcement and restore keyboard focus after retry and dismissal', async ({
	page
}) => {
	await visit(page, '/examples?preview=1&example=CustomDialog');
	const open = page.getByRole('button', { name: 'Create project' });
	await open.press('Enter');
	const dialog = page.getByRole('dialog', { name: 'New project' });
	const save = dialog.getByRole('button', { name: 'Save' });
	await dialog.getByLabel('Project name').fill('Kepler');
	await dialog.getByLabel('Work offline').check();
	await save.press('Enter');
	await expect(dialog.getByRole('status')).toHaveText('Submitting…');
	await expect(save).toBeDisabled();
	await page.keyboard.press('Enter');
	await expect(dialog.getByRole('alert')).toHaveText('You’re offline. Reconnect and try again.');
	await expect(save).toBeFocused();
	await dialog.getByLabel('Work offline').uncheck();
	await save.press('Enter');
	await expect(dialog.getByRole('alert')).toHaveCount(0);
	await expect(dialog.getByRole('status')).toHaveText('Submitting…');
	await page.keyboard.press('Escape');
	await expect(open).toBeFocused();
	await expect(dialog).toHaveCount(0);
});

test('a zoomed range popover fits the viewport and returns focus to its trigger', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 960 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/examples?preview=1&example=DateRangePicker');
	const trigger = page.getByTestId('preview').locator('.picker-trigger').first();
	await trigger.evaluate(() => {
		document.documentElement.style.zoom = '4';
	});
	await trigger.press('Enter');
	const panel = page.getByRole('dialog');
	await expect(panel).toBeVisible();
	await expect
		.poll(() =>
			panel.evaluate((node) => {
				const rect = node.getBoundingClientRect();
				return (
					rect.left >= 0 &&
					rect.top >= 0 &&
					rect.right <= innerWidth + 1 &&
					rect.bottom <= innerHeight + 1
				);
			})
		)
		.toBe(true);
	await page.keyboard.press('Escape');
	await expect(trigger).toBeFocused();
});

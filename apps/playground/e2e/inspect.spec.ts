import { visit } from './visit';
import { expect, test } from '@playwright/test';

const preview = (name: string) => '/examples?example=' + name + '&preview=1';

test('side by side themes receive the same live edits and independent settings', async ({
	page
}) => {
	await visit(page, '/examples');

	await page.getByRole('button', { name: 'Compare themes' }).click();
	const first = page.frameLocator('[title="First Button preview"]');
	const second = page.frameLocator('[title="Second Button preview"]');
	await expect(first.locator('html')).toHaveClass('dark');
	await expect(second.locator('html')).toHaveClass('light');
	await page.getByLabel('Second theme').selectOption('black');
	await page.getByLabel('Label', { exact: true }).fill('Update report');
	for (const frame of [first, second])
		await expect(frame.getByRole('button', { name: 'Update report' })).toBeVisible();
	await expect(first.locator('html')).toHaveClass('dark');
	await expect(second.locator('html')).toHaveClass('black');
	await page.setViewportSize({ width: 360, height: 720 });
	await expect
		.poll(() => page.evaluate(() => document.documentElement.scrollWidth))
		.toBeLessThanOrEqual(360);
});

test('motion inspection restores playback rates and checks follow the selected component', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await visit(page, '/examples?example=Spinner');
	const speed = page.getByLabel('Motion playback speed');
	const spinner = page.getByTestId('preview').locator('.sl-spinner');
	const rate = () => spinner.evaluate((node) => node.getAnimations()[0]?.playbackRate);
	await expect(spinner).toBeVisible();
	await speed.selectOption('0.25');
	await expect.poll(rate).toBe(0.25);
	await speed.selectOption('1');
	await expect.poll(rate).toBe(1);
	const checklist = page.getByRole('button', { name: /Accessibility \d\/5/ });
	await checklist.click();
	await page.getByLabel(/Reach every action/).check();
	await expect(checklist).toContainText('1/5');
	await page.getByRole('tab', { name: 'Button', exact: true }).click();
	await expect(checklist).toContainText('0/5');
	await page.getByRole('tab', { name: 'Spinner' }).click();
	await expect(page.getByLabel(/Reach every action/)).toBeChecked();
});

test('changing locale updates calendar labels and grouped page counts together', async ({
	page
}) => {
	await visit(page, preview('LocaleProvider'));
	await expect(page.getByRole('textbox', { name: 'Dátum' })).toBeVisible();
	await expect(page.getByRole('navigation', { name: 'Stránkovanie' })).toContainText(/z 10\s000/);
	await page.getByRole('radio', { name: 'English' }).check();
	await expect(page.getByRole('textbox', { name: 'Date' })).toHaveValue('08/12/2026');
	await expect(page.getByRole('navigation', { name: 'Pagination' })).toContainText('of 10,000');
});

test('popover flips above its anchor, restores focus and adapts to a mobile sheet', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, preview('Popover'));
	const trigger = page.getByRole('button', { name: 'Map layers' });
	const surface = page.getByRole('dialog', { name: 'Map layers' });
	await trigger.evaluate((el) =>
		Object.assign(el.parentElement!.style, { position: 'fixed', bottom: '8px', right: '8px' })
	);
	await trigger.press('Enter');
	await expect(surface).toHaveAttribute('data-side', 'top');
	await page.keyboard.press('Escape');
	await expect(trigger).toBeFocused();
	await trigger.click();
	await page.mouse.click(15, 100);
	await expect(surface).toBeHidden();
	await trigger.click();
	await page.setViewportSize({ width: 360, height: 760 });
	await expect(surface).toHaveAttribute('open', '');
	const bounds = (await surface.boundingBox())!;
	expect(bounds.width).toBe(360);
	expect(bounds.y + bounds.height).toBeCloseTo(760, 1);
	await surface.getByRole('button', { name: 'Done' }).click();
	await expect(trigger).toBeFocused();
});

test('context menu shares keyboard, pointer and press-and-hold actions', async ({ page }) => {
	await visit(page, preview('ContextMenu'));
	const target = page.getByRole('group', { name: 'Observation actions' });
	await target.click({ button: 'right' });
	await expect(page.getByRole('menuitem', { name: 'Pin' })).toBeFocused();
	await page.keyboard.press('End');
	await page.keyboard.press('Enter');
	await expect(target).toContainText('Archived');
	await expect(target).toBeFocused();
	await target.press('Shift+F10');
	await expect(page.getByRole('menuitem', { name: 'Pin' })).toBeDisabled();
	await expect(page.getByRole('menuitem', { name: 'Restore' })).toBeFocused();
	await page.keyboard.press('Escape');
	await target.dispatchEvent('pointerdown', {
		pointerId: 1,
		isPrimary: true,
		pointerType: 'touch',
		clientX: 60,
		clientY: 120
	});
	await page.getByRole('menuitem', { name: 'Restore' }).click();
	await expect(target).toContainText('In notebook');
});

test('booking, account and dashboard examples update from real controls', async ({ page }) => {
	await visit(page, preview('Booking'));
	const canvas = page.getByTestId('preview');
	await canvas.getByRole('textbox', { name: 'Check in' }).fill('2026-09-10');
	await canvas.getByRole('textbox', { name: 'Check out' }).fill('2026-09-13');
	await canvas.getByRole('button', { name: 'Review stay' }).click();
	await expect(canvas.getByRole('status')).toContainText('2026-09-10 at 18:30 · €270');
	await visit(page, preview('AccountSettings'));
	const name = canvas.getByRole('textbox', { name: 'Display name' });
	await name.fill('Ann');
	await canvas.getByRole('button', { name: 'Discard' }).click();
	await expect(name).toHaveValue('Sam Lee');
	await name.fill('Ann');
	await canvas.getByRole('button', { name: 'Save profile' }).click();
	await expect(canvas).toContainText('Changes saved locally');
	await visit(page, preview('Dashboard'));
	await expect(canvas.getByText('33', { exact: true })).toBeVisible();
	await canvas.getByRole('radio', { name: 'Month' }).check();
	await expect(canvas.getByText('137', { exact: true })).toBeVisible();
});

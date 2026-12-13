import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('component search handles an empty result, wrapping, dismissal and navigation', async ({
	page
}) => {
	await visit(page, '/forms');

	const launcher = page.getByRole('button', { name: 'Find component' });
	await launcher.press('Control+k');
	const search = page.getByRole('combobox', { name: 'Search components' });
	await expect(search).toBeFocused();
	const options = page.getByRole('option');
	await search.press('ArrowUp');
	await expect(options.last()).toHaveAttribute('aria-selected', 'true');
	await search.press('ArrowDown');
	await expect(options.first()).toHaveAttribute('aria-selected', 'true');
	await search.fill('not a component');
	await expect(page.getByRole('dialog').getByRole('status')).toHaveText('No components found');
	await search.press('Escape');
	await expect(launcher).toBeFocused();
	await launcher.press('Meta+k');
	await expect(search).toHaveValue('');
	await search.fill('data grid');
	await expect(options).toHaveCount(1);
	await search.press('Enter');
	await expect(page).toHaveURL(/examples\?example=DataGrid$/);
	await expect(page.getByTestId('preview').getByRole('grid')).toBeVisible();
});

test('device widths resize a live example and receive edits and resets', async ({ page }) => {
	await visit(page, '/examples?example=Input');
	const devices = page.getByRole('group', { name: 'Preview width' });
	const frame = page.frameLocator('iframe[title="Input preview"]');
	const input = frame.getByRole('textbox');
	for (const [name, width] of [
		['Mobile', 375],
		['Tablet', 768],
		['Desktop', 1280]
	] as const) {
		await devices.getByRole('button', { name }).click();
		await expect
			.poll(() => input.evaluate((el) => el.ownerDocument.defaultView!.innerWidth))
			.toBe(width);
		if (name === 'Mobile') await input.fill('My draft');
		await expect(input).toHaveValue('My draft');
	}
	await page.getByRole('textbox', { name: 'Label', exact: true }).fill('Job');
	await expect(input).toHaveAccessibleName('Job');
	await expect(input).toHaveValue('My draft');
	await page.getByRole('button', { name: 'Reset', exact: true }).click();
	await expect(input).toHaveValue('');
	await expect(input).toHaveAccessibleName('Project');
	await devices.getByRole('button', { name: 'Fit' }).click();
	await expect(page.locator('iframe')).toHaveCount(0);
});

test('standalone view retains settings locally without putting them in the URL', async ({
	page
}) => {
	await visit(page, '/examples');

	await page.getByRole('textbox', { name: 'Label', exact: true }).fill('Save draft');
	await page.getByRole('button', { name: 'Theme', exact: true }).press('Enter');
	await page.getByLabel('Corner radius').selectOption('24px');
	await page.keyboard.press('Escape');
	await page.getByRole('button', { name: 'Standalone preview' }).click();
	await expect(page).toHaveURL(/examples\?example=Button&preview=1$/);
	await expect(page.getByRole('button', { name: 'Find component' })).toHaveCount(0);
	const preview = page.getByTestId('preview').getByRole('button', { name: 'Save draft' });
	await expect(preview).toHaveCSS('border-radius', '24px');
	await page.getByRole('button', { name: 'Back to examples' }).click();
	await expect(page.getByRole('textbox', { name: 'Label', exact: true })).toHaveValue('Save draft');
	await expect(preview).toHaveCSS('border-radius', '24px');
});

test('the example toolbar and tab marker stay aligned at narrow and zoomed sizes', async ({
	page
}) => {
	await visit(page, '/examples?example=EmptyState');
	const selected = page.getByRole('tab', { name: 'EmptyState' });
	await expect(selected).toHaveAttribute('aria-selected', 'true');
	for (const [width, zoom] of [
		[280, 1],
		[720, 1.25],
		[1920, 1.5]
	]) {
		await page.setViewportSize({ width, height: 800 });
		await page.evaluate((zoom) => (document.documentElement.style.zoom = String(zoom)), zoom);
		await expect
			.poll(() =>
				selected.evaluate((el) => {
					const line = el.querySelector('.sl-tab-indicator')!;
					const label = line.previousElementSibling!.getBoundingClientRect();
					const marker = line.getBoundingClientRect();
					return Math.max(
						Math.abs(marker.left - label.left),
						Math.abs(marker.right - label.right),
						document.documentElement.scrollWidth - innerWidth
					);
				})
			)
			.toBeLessThanOrEqual(1);
	}
});

import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('direct page entry validates page numbers and keeps keyboard focus', async ({ page }) => {
	await visit(page, '/examples?example=Pagination');
	const preview = page.getByTestId('preview');
	const nav = preview.getByRole('navigation', { name: 'Pagination' });
	const current = nav.locator('[aria-current="page"]');
	const entry = nav.getByRole('textbox', { name: 'Go to page' });
	const go = nav.getByRole('button', { name: 'Go', exact: true });
	const next = nav.getByRole('button', { name: 'Next page' });
	const error = 'Enter a whole page number from 1 to 10,000.';
	await expect(entry).toHaveAttribute('inputmode', 'numeric');
	await expect(entry).toHaveAccessibleDescription('of 10,000');
	await expect(entry).toHaveValue('1');

	for (const value of ['', 'abc', '1.5', '2e3', '0', '-1', '10001']) {
		await entry.fill(value);
		await entry.press('Enter');
		await expect(current).toHaveText('1');
		await expect(entry).toBeFocused();
		await expect(entry).toHaveAttribute('aria-invalid', 'true');
		await expect(nav.getByRole('status').filter({ hasText: error })).toBeVisible();
		await expect(entry).toHaveAccessibleDescription('of 10,000 ' + error);
	}

	await entry.press('Escape');
	await expect(entry).toHaveValue('1');
	await expect(entry).not.toHaveAttribute('aria-invalid', 'true');

	await entry.fill('7246');
	await entry.press('Enter');
	await expect(current).toHaveText('7246');
	await expect(entry).toBeFocused();
	await expect(nav.getByRole('status').filter({ hasText: 'Page 7,246 of 10,000' })).toHaveCount(1);
	await expect(preview.getByText('Showing orders 21,736–21,738 of 30,000')).toBeVisible();

	await next.press('Enter');
	await expect(entry).toHaveValue('7247');
	await expect(next).toBeFocused();

	await entry.fill('10000');
	await go.click();
	await expect(current).toHaveText('10000');
	await expect(next).toBeDisabled();
	await expect(preview.getByText('Showing orders 29,998–30,000 of 30,000')).toBeVisible();
});

test('page entry and the current page fit inside the example at narrow widths', async ({
	page
}) => {
	await page.setViewportSize({ width: 320, height: 760 });
	await visit(page, '/examples?example=Pagination');
	const nav = page.getByTestId('preview').getByRole('navigation', { name: 'Pagination' });
	const entry = nav.getByRole('textbox', { name: 'Go to page' });
	const go = nav.getByRole('button', { name: 'Go', exact: true });
	const current = nav.locator('[aria-current="page"]');
	await entry.fill('10000');
	await go.click();

	for (const width of [320, 375, 1280]) {
		await page.setViewportSize({ width, height: 760 });
		await expect(current).toHaveText('10000');
		await expect
			.poll(() =>
				nav.evaluate((element) => {
					const bounds = element.getBoundingClientRect();
					const rail = element.querySelector('.sl-page-window')!.getBoundingClientRect();
					const active = element.querySelector('[aria-current="page"]')!.getBoundingClientRect();
					const input = element.querySelector('input')!.getBoundingClientRect();
					const goButton = element.querySelector('.sl-page-go')!.getBoundingClientRect();
					return (
						active.left >= rail.left &&
						active.right <= rail.right &&
						[input, goButton].every(
							(rect) => rect.left >= bounds.left && rect.right <= bounds.right
						)
					);
				})
			)
			.toBe(true);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
	}
});

test('page entry exposes control borders and keyboard focus in forced colors', async ({
	page,
	browserName
}) => {
	test.skip(browserName !== 'chromium', 'Forced colors are verified in Chromium');
	await page.emulateMedia({ forcedColors: 'active' });
	await visit(page, '/examples?example=Pagination');
	const nav = page.getByTestId('preview').getByRole('navigation', { name: 'Pagination' });
	const entry = nav.getByRole('textbox', { name: 'Go to page' });
	const go = nav.getByRole('button', { name: 'Go', exact: true });
	await nav.getByRole('button', { name: 'Next page' }).press('Tab');
	await expect(entry).toBeFocused();
	await expect(entry).toHaveCSS('outline-style', 'solid');
	await expect(entry).toHaveCSS('border-top-style', 'solid');
	await entry.press('Tab');
	await expect(go).toBeFocused();
	await expect(go).toHaveCSS('outline-style', 'solid');
	await expect(go).toHaveCSS('border-top-style', 'solid');
});

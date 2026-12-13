import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('pagination holds its width and keeps keyboard focus through page changes', async ({
	page
}) => {
	await visit(page, '/data#pagination');
	const nav = page.getByRole('navigation', { name: 'Pagination' });
	const current = nav.locator('[aria-current="page"]');
	const next = nav.getByRole('button', { name: 'Next page' });
	const indicator = nav.locator('.sl-page-indicator');
	const window = nav.locator('.sl-page-window');
	await expect(current).toHaveText('3');
	const initial = (await window.boundingBox())!;
	await nav.getByRole('button', { name: '5', exact: true }).press('Enter');
	await expect(current).toHaveText('5');
	await expect(current).toBeFocused();
	await expect(page.getByTestId('section-pagination').locator('.result')).toContainText('Page 5');
	await next.press('Enter');
	await expect(current).toHaveText('6');
	await expect(next).toBeFocused();
	expect((await window.boundingBox())!.width).toBeCloseTo(initial.width);
	await nav.getByRole('button', { name: '13', exact: true }).press('Enter');
	await expect(current).toHaveText('13');
	await expect(next).toBeDisabled();
	await expect
		.poll(async () =>
			Math.abs((await indicator.boundingBox())!.x - (await current.boundingBox())!.x)
		)
		.toBeLessThan(1);
});

test('the current page stays in view on small screens with reduced motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/data#pagination');
	const nav = page.getByRole('navigation', { name: 'Pagination' });
	await nav.getByRole('button', { name: '13', exact: true }).click();
	for (const width of [375, 280, 720]) {
		await page.setViewportSize({ width, height: 520 });
		const active = nav.locator('[aria-current="page"]');
		await expect(active).toHaveText('13');
		await expect
			.poll(() =>
				active.evaluate((el) => {
					const bounds = el.closest('.sl-page-window')!.getBoundingClientRect();
					const rect = el.getBoundingClientRect();
					return rect.left >= bounds.left && rect.right <= bounds.right;
				})
			)
			.toBe(true);
	}
	const previous = nav.getByRole('button', { name: 'Previous page' });
	await previous.press('Enter');
	await expect(nav.locator('[aria-current="page"]')).toHaveText('12');
	expect(await nav.locator('.sl-page-indicator').evaluate((el) => el.getAnimations().length)).toBe(
		0
	);
});

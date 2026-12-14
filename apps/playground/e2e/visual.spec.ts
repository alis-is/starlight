import { examples, preview } from './previews';
import { visit } from './visit';
import { expect, test } from '@playwright/test';

// Use the same rasterizer as CI. Interaction and layout tests run on all platforms.
test.skip(process.platform !== 'linux', 'Pixel baselines use Chromium on Linux.');

test.use({ reducedMotion: 'reduce', viewport: { width: 1100, height: 820 } });

for (const theme of ['dark', 'light', 'black', 'candy']) {
	test(`${theme} fields and confirmation dialog`, async ({ page }) => {
		await page.addInitScript((theme) => localStorage.setItem('theme', theme), theme);
		await visit(page, '/forms');
		await expect(page.locator('html')).toHaveClass(theme);
		await page.evaluate(() => document.fonts.ready);
		const fields = page.getByTestId('section-inputs').locator('.field-grid').first();
		await page.getByLabel('Email', { exact: true }).fill('invalid');
		await expect(fields).toContainText('Invalid email');
		await expect(fields).toHaveScreenshot(`${theme}-fields.png`, { maxDiffPixelRatio: 0.003 });

		const password = page
			.locator('.sl-input')
			.filter({ has: page.getByLabel('Password', { exact: true }) });
		await expect(password).toHaveScreenshot(theme + '-password.png', { maxDiffPixelRatio: 0.002 });

		await visit(page, '/overlays');
		await page.getByRole('button', { name: 'Confirm', exact: true }).press('Enter');
		await page.evaluate(() => document.fonts.ready);
		await expect(page.getByRole('dialog').locator('.sl-dialog-panel')).toHaveScreenshot(
			`${theme}-confirm.png`,
			{ maxDiffPixelRatio: 0.003 }
		);
	});
}

test.describe('component previews', () => {
	test.use({ viewport: { width: 560, height: 800 }, timezoneId: 'UTC', locale: 'en-US' });
	for (const name of examples) {
		test(name, async ({ page }) => {
			const component = await preview(page, name);
			await expect(component).toBeVisible();
			// Geist Latin omits Arabic and some Slovak glyphs. Pin their fallback across Linux hosts.
			if (['TimePicker', 'BookingDates', 'LocaleProvider'].includes(name)) {
				await page.addStyleTag({
					content: 'body { font-family: Geist, "DejaVu Sans", sans-serif }'
				});
				await page.evaluate(() => document.fonts.ready);
			}
			for (const theme of ['dark', 'light', 'black', 'candy']) {
				await page.evaluate((theme) => (document.documentElement.className = theme), theme);
				await expect(component).toHaveScreenshot(theme + '-' + name + '.png', {
					animations: 'disabled',
					maxDiffPixelRatio: 0.002
				});
			}
		});
	}
});

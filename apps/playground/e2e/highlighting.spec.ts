import { visit } from './visit';
import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

test('highlighted source stays exact after prop edits and in the manual copy selection', async ({
	page
}) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'clipboard', {
			value: { writeText: () => Promise.reject(new Error('Clipboard unavailable')) }
		});
	});
	await visit(page, '/examples');

	const code = page.locator('.code pre code');
	const original = (await code.textContent())!;
	const label = 'Save "draft" {1} & <more>';
	const editedString = String.raw`"Save \"draft\" {1} & \u003cmore>"`;
	const edited = original.replace('"Save changes"', `{${editedString}}`);
	await page.getByLabel('Label', { exact: true }).fill(label);
	await expect(code).toHaveJSProperty('textContent', edited);
	await expect(
		code.locator('[data-syntax="string"]').filter({ hasText: editedString })
	).toHaveCount(1);
	await expect(code.locator('*:not(span)')).toHaveCount(0);
	await page.getByRole('button', { name: 'Copy code' }).click();
	await expect(page.getByText('Code selected.', { exact: false })).toBeVisible();
	expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(edited);
});

test('script, CSS and markup tokens are legible in every playground theme', async ({ page }) => {
	await visit(page, '/examples?example=Terminal');
	const code = page.locator('.code pre code');
	const token = (kind: string, text: string | RegExp) =>
		code.locator(`[data-syntax="${kind}"]`).filter({ hasText: text });
	await expect(token('comment', /^\/\/ Install the optional/)).toBeVisible();
	await expect(token('keyword', /^import$/).first()).toBeVisible();
	await expect(token('tag', /^<Terminal$/)).toBeVisible();
	await expect(token('attribute', /^display$/).first()).toBeVisible();
	await expect(token('string', /^"12rem"$/)).toBeVisible();

	const switcher = page.getByTestId('theme-switch');
	for (const theme of ['dark', 'light', 'black', 'candy']) {
		await switcher.getByRole('button', { name: theme, exact: true }).click();
		await expect(page.locator('html')).toHaveClass(theme);
		const palette = await code.locator('[data-syntax]').evaluateAll((tokens) => {
			const panel = tokens[0].closest('.code')!;
			const luminance = (color: string) => {
				const channels = color.match(/\d+/g)!.slice(0, 3).map(Number);
				const values = channels.map((channel) => {
					const normalized = channel / 255;
					return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
				});
				return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
			};
			const background = luminance(getComputedStyle(panel).backgroundColor);
			const foregrounds = new Set(tokens.map((token) => getComputedStyle(token).color));
			return Array.from(foregrounds, (color) => {
				const foreground = luminance(color);
				return (
					(Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05)
				);
			});
		});
		expect(palette.length, theme).toBeGreaterThanOrEqual(5);
		expect(Math.min(...palette), theme).toBeGreaterThanOrEqual(7);
	}

	await page.emulateMedia({ forcedColors: 'active' });
	const foreground = await code.evaluate((element) => getComputedStyle(element).color);
	await expect(token('comment', /^\/\/ Install the optional/)).toHaveCSS('color', foreground);
	await expect(token('tag', /^<Terminal$/)).toHaveCSS('color', foreground);
});

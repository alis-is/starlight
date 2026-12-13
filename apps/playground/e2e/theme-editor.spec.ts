import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('theme settings update the preview and match the CSS export', async ({
	page,
	context,
	browserName
}) => {
	if (browserName === 'chromium') {
		await context.grantPermissions(['clipboard-write', 'clipboard-read']);
	}
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/examples');

	const root = page.locator('html');
	const rootAccent = await root.evaluate((el) => getComputedStyle(el).getPropertyValue('--accent'));
	const preview = page.getByTestId('preview');
	const button = preview.getByRole('button', { name: 'Save changes' });
	const originalStyles = await button.evaluate((el) => {
		const style = getComputedStyle(el);
		return { background: style.backgroundColor, radius: style.borderRadius, size: style.fontSize };
	});
	const theme = page.getByRole('button', { name: 'Theme', exact: true });
	await theme.press('Enter');
	const editor = page.getByRole('dialog', { name: 'Preview theme' });
	await expect(editor).toBeVisible();
	const css = editor.getByRole('textbox', { name: 'Theme CSS' });
	const accent = editor.getByRole('textbox', { name: 'Accent', exact: true });
	await accent.fill('#b43');
	await expect(editor.getByLabel('Accent color picker')).toHaveValue('#bb4433');
	await expect(button).toHaveCSS('background-color', 'rgb(187, 68, 51)');
	await accent.fill('#invalid');
	await expect(accent).toHaveAttribute('aria-invalid', 'true');
	await expect(button).toHaveCSS('background-color', 'rgb(187, 68, 51)');
	await accent.fill('#bb4433');
	await editor.getByLabel('Corner radius').selectOption('24px');
	await editor.getByLabel('Density').selectOption('compact');
	await editor.getByLabel('Font family').selectOption('Georgia, serif');
	await editor.getByLabel('Font size').selectOption('1.125rem');
	await expect(button).toHaveCSS('border-radius', '24px');
	// Firefox rounds to 1/60 of a CSS pixel.
	expect(await button.evaluate((el) => parseFloat(getComputedStyle(el).paddingTop))).toBeCloseTo(
		7.875,
		1
	);
	await expect(button).toHaveCSS('font-family', 'Georgia, serif');
	await expect(button).toHaveCSS('font-size', '15.75px');
	await expect(preview).toHaveAttribute('data-sl-density', 'compact');
	await expect(root).toHaveCSS('--accent', rootAccent);

	const exported = await css.inputValue();
	expect(exported).toContain('<div data-sl-theme data-sl-density="compact">');
	expect(exported).toContain('--accent: #bb4433;');
	expect(exported).toContain('--border-radius: 24px;');
	expect(exported).toContain('font-family: Georgia, serif;');
	expect(exported).toContain('--font-size: 1.125rem;');
	if (browserName === 'chromium') {
		await editor.getByRole('button', { name: 'Copy CSS' }).click();
		await expect(editor.getByRole('button', { name: 'CSS copied' })).toBeVisible();
		expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(exported);
	}

	await editor.getByRole('button', { name: 'Reset theme' }).click();
	await expect(css).toHaveValue('');
	await expect(preview).not.toHaveAttribute('data-sl-density');
	await expect(button).toHaveCSS('background-color', originalStyles.background);
	await expect(button).toHaveCSS('border-radius', originalStyles.radius);
	await expect(button).toHaveCSS('font-size', originalStyles.size);
});

test('the theme panel stays within narrow screens and can be dismissed by keyboard', async ({
	page
}) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await visit(page, '/examples');

	const theme = page.getByRole('button', { name: 'Theme', exact: true });
	await theme.press('Enter');
	const editor = page.getByRole('dialog', { name: 'Preview theme' });
	await expect(editor).toBeInViewport({ ratio: 1 });
	await editor.getByRole('textbox', { name: 'Accent', exact: true }).focus();
	await page.keyboard.press('Escape');
	await expect(editor).toBeHidden();
	await expect(theme).toBeFocused();
	await expect(theme).toHaveAttribute('aria-expanded', 'false');
});

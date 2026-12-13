import { visit } from './visit';
import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

test('color editing supports keyboard controls, selectable notation, and external form reset', async ({
	page
}) => {
	await visit(page, '/examples?example=ColorPicker');
	const preview = page.getByTestId('preview');
	const input = preview.getByRole('textbox', { name: 'Brand color' });
	const save = preview.getByRole('button', { name: 'Save color' });
	const output = preview.getByLabel('Saved color');
	await expect(input).toHaveValue('#7462E4');

	await input.fill('rgba(255, 0, 0, 0.5)');
	await input.press('Alt+ArrowDown');
	const panel = page.getByRole('dialog', { name: 'Choose color' });
	await expect(panel).toBeVisible();
	const opacity = panel.getByRole('slider', { name: 'Opacity', exact: true });
	await expect(opacity).toHaveValue('50');
	await opacity.press('ArrowDown');
	await expect(input).toHaveValue('#FF00007D');

	await panel.getByRole('radio', { name: 'HEX' }).press('ArrowRight');
	await expect(input).toHaveValue('rgb(255 0 0 / 49.02%)');
	await panel.getByRole('radio', { name: 'RGB' }).press('ArrowRight');
	await expect(input).toHaveValue('hsl(0 100% 50% / 49.02%)');
	const editor = panel.getByRole('textbox', { name: 'Color value' });
	await editor.fill('hsl(120deg 100% 25% / 50%)');
	await editor.press('Enter');
	await expect(panel).toBeHidden();
	await expect(input).toBeFocused();
	await expect(input).toHaveValue('hsl(120 100% 25.1% / 50.2%)');

	await save.click();
	await expect(output).toHaveText('#00800080');
	await input.fill('rgb(999, 0, 0)');
	await save.click();
	await expect(input).toHaveAttribute('aria-invalid', 'true');
	await expect(preview.getByText('Enter a HEX, RGB, or HSL color.')).toBeVisible();
	await expect(output).toHaveText('#00800080');

	await input.clear();
	expect(await input.evaluate((node: HTMLInputElement) => node.validity.valueMissing)).toBe(true);
	await input.press('Tab');
	await preview.getByRole('button', { name: 'Reset color' }).click();
	await expect(output).toBeHidden();
	await expect(input).toHaveValue(/^hsl\(/);
	await save.click();
	await expect(output).toHaveText('#7462E4');
});

test('the mobile color sheet has keyboard axes and tracks a drag beyond the spectrum', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 800 });
	await visit(page, '/examples?example=ColorPicker');
	const preview = page.getByTestId('preview');
	const trigger = preview.getByRole('button', { name: 'Choose color' });
	const input = preview.getByRole('textbox', { name: 'Brand color' });
	await trigger.press('Enter');
	const panel = page.getByRole('dialog', { name: 'Choose color' });
	await expect(panel).toHaveJSProperty('tagName', 'DIALOG');
	const saturation = panel.getByRole('slider', { name: 'Saturation', exact: true });
	await saturation.press('ArrowRight');
	await expect(saturation).toHaveValue('58');
	const brightness = panel.getByRole('slider', { name: 'Brightness', exact: true });
	await brightness.press('ArrowUp');
	await expect(brightness).toHaveValue('90');

	const spectrum = panel.locator('.spectrum');
	await expect(spectrum).toBeInViewport();
	const bounds = (await spectrum.boundingBox())!;
	await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
	await page.mouse.down();
	await page.mouse.move(bounds.x + bounds.width + 5, bounds.y - 5);
	await page.mouse.up();
	await expect(saturation).toHaveValue('100');
	await expect(brightness).toHaveValue('100');
	await panel.getByRole('button', { name: 'Done' }).click();
	await expect(panel).toBeHidden();
	await expect(trigger).toBeFocused();
	await expect(input).not.toHaveValue('#7462E4');
});

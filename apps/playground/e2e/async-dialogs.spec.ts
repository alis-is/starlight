import { visit } from './visit';
import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

test('submission validates, keeps the draft after failure and closes after success', async ({
	page
}) => {
	await page.clock.install();
	await visit(page, '/overlays');
	const opener = page.getByRole('button', { name: 'Async' });
	await opener.press('Enter');
	const dialog = page.getByRole('dialog', { name: 'Save observation log' });
	const field = dialog.getByLabel('Log name');
	const fail = dialog.getByLabel('Simulate a failure');
	const save = dialog.getByRole('button', { name: 'Save', exact: true });
	await save.click();
	await expect(field).toBeFocused();
	await field.fill('December');
	await fail.check();
	await field.press('Enter');
	await expect(dialog.getByRole('status')).toHaveText('Submitting…');
	await expect(save).toBeDisabled();
	await expect(dialog.locator('form')).toHaveAttribute('inert', '');
	await page.clock.fastForward(900);
	await expect(dialog.getByRole('alert')).toContainText('Save failed.');
	await expect(field).toHaveValue('December');
	await fail.uncheck();
	await save.click();
	await expect(dialog.getByRole('alert')).toHaveCount(0);
	await page.clock.fastForward(900);
	await expect(dialog.getByRole('status')).toHaveText('Done');
	await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeDisabled();
	await page.clock.fastForward(700);
	await expect(dialog).toBeHidden();
	await expect(opener).toBeFocused();
	await expect(page.getByTestId('dialog-result')).toHaveText('Saved December');
});

test('cancelling an in-flight save ignores its result after reopening', async ({ page }) => {
	await page.clock.install();
	await visit(page, '/overlays');
	const opener = page.getByRole('button', { name: 'Async' });
	await opener.press('Enter');
	const dialog = page.getByRole('dialog');
	await dialog.getByLabel('Log name').fill('Old draft');
	const save = dialog.getByRole('button', { name: 'Save', exact: true });
	const before = await save.boundingBox();
	await dialog.getByLabel('Log name').press('Enter');
	await expect(dialog.getByRole('status')).toHaveText('Submitting…');
	expect(await save.boundingBox()).toEqual(before);
	await page.keyboard.press('Escape');
	await expect(opener).toBeFocused();
	await opener.press('Enter');
	await expect(dialog.getByLabel('Log name')).toHaveValue('');
	await page.clock.fastForward(1000);
	await page.clock.fastForward(700);
	await expect(dialog.getByRole('status')).toBeEmpty();
	await expect(dialog.getByRole('button', { name: 'Save', exact: true })).toBeEnabled();
	await expect(page.getByTestId('dialog-result')).toHaveText('save cancelled');
});

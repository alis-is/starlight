import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('named dialogs settle on dismissal and restore keyboard focus', async ({ page }) => {
	await visit(page, '/overlays');

	const openAlert = page.getByRole('button', { name: 'Alert', exact: true });
	await openAlert.press('Enter');
	const alert = page.getByRole('dialog', { name: 'Export complete' });
	await expect(alert).toHaveAccessibleDescription(
		'Your observation log has been saved as a CSV file.'
	);
	await expect(alert.getByRole('button', { name: 'Close' })).toBeFocused();
	await page.mouse.click(10, 10);
	await expect(alert).toBeHidden();
	await expect(openAlert).toBeFocused();
	await expect(page.getByTestId('dialog-result')).toHaveText('alert closed');

	const openConfirm = page.getByRole('button', { name: 'Confirm', exact: true });
	await openConfirm.press('Enter');
	const confirm = page.getByRole('dialog', { name: 'Delete observation?' });
	await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
	await page.mouse.click(10, 10);
	await expect(confirm).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(confirm).toBeHidden();
	await expect(openConfirm).toBeFocused();
	await expect(page.getByTestId('dialog-result')).toHaveText('cancelled');
});

test('prompt focuses its named field and can submit with zero animation duration', async ({
	page
}) => {
	await visit(page, '/overlays');
	await page.locator('html').evaluate((element) => {
		element.style.setProperty('--sl-duration', '0s');
	});

	const openPrompt = page.getByRole('button', { name: 'Prompt', exact: true });
	await openPrompt.press('Enter');
	const prompt = page.getByRole('dialog', { name: 'Your name?' });
	const field = prompt.getByRole('textbox', { name: 'Your name?' });
	await expect(field).toBeFocused();
	await field.fill('Ada');
	await field.press('Enter');
	await expect(prompt).toBeHidden();
	await expect(openPrompt).toBeFocused();
	await expect(page.getByTestId('dialog-result')).toHaveText('prompt: Ada');
});

test('dialog actions remain in order and fit narrow viewports', async ({ page }) => {
	await visit(page, '/overlays');
	await page.getByRole('button', { name: 'Confirm', exact: true }).press('Enter');
	const dialog = page.getByRole('dialog', { name: 'Delete observation?' });
	const actions = dialog.locator('.sl-dialog-actions');
	const cancel = dialog.getByRole('button', { name: 'Cancel' });
	const confirm = dialog.getByRole('button', { name: 'Delete' });
	// A trial click can finish before the scale transition has started.
	await dialog.locator('.sl-dialog-panel').evaluate(async (panel) => {
		await Promise.all(panel.getAnimations().map((animation) => animation.finished));
	});
	const desktop = (await actions.boundingBox())!;
	const desktopCancel = (await cancel.boundingBox())!;
	const desktopConfirm = (await confirm.boundingBox())!;
	expect(desktopCancel.x).toBeGreaterThan(desktop.x);
	expect(desktopCancel.x).toBeLessThan(desktopConfirm.x);
	expect(desktopConfirm.x + desktopConfirm.width).toBeCloseTo(desktop.x + desktop.width);

	await page.setViewportSize({ width: 280, height: 480 });
	const mobileCancel = (await cancel.boundingBox())!;
	const mobileConfirm = (await confirm.boundingBox())!;
	expect(mobileCancel.x).toBeGreaterThanOrEqual(0);
	expect(mobileCancel.x).toBeLessThan(mobileConfirm.x);
	expect(mobileCancel.width).toBeCloseTo(mobileConfirm.width);
	expect(mobileConfirm.x + mobileConfirm.width).toBeLessThanOrEqual(280);
});

test('select menu stays within the modal and Escape dismisses the active layer', async ({
	page
}) => {
	await visit(page, '/overlays');
	const openSelect = page.getByRole('button', { name: 'Select', exact: true });
	await openSelect.press('Enter');
	const dialog = page.getByRole('dialog', { name: 'Choose a destination' });
	const trigger = dialog.getByRole('button', { name: /^Options/ });
	const confirm = dialog.getByRole('button', { name: 'Confirm' });
	const europa = dialog.getByRole('menuitem', { name: 'Europa' });

	await expect(trigger).toBeFocused();
	await expect(confirm).toBeDisabled();
	await trigger.press('Enter');
	await expect(europa).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(europa).toBeHidden();
	await expect(trigger).toBeFocused();
	await expect(dialog).toBeVisible();

	await trigger.press('Enter');
	await europa.click();
	await expect(confirm).toBeEnabled();
	await confirm.click();
	await expect(dialog).toBeHidden();
	await expect(openSelect).toBeFocused();
	await expect(page.getByTestId('dialog-result')).toHaveText('destination: europa');
});

test('the header dismiss control cancels and restores focus even when reopening quickly', async ({
	page
}) => {
	await visit(page, '/overlays');
	const opener = page.getByRole('button', { name: 'Prompt', exact: true });
	const prompt = page.getByRole('dialog', { name: 'Your name?' });
	await opener.press('Enter');
	await prompt.getByRole('textbox').fill('Unsaved');
	await prompt.getByRole('button', { name: 'Dismiss' }).press('Enter');
	await expect(opener).toBeFocused();
	await expect(page.getByTestId('dialog-result')).toHaveText('prompt cancelled');
	await opener.press('Enter');
	await expect(prompt.getByRole('textbox')).toBeFocused();
	await expect(prompt.getByRole('textbox')).toHaveValue('');
	await page.keyboard.press('Escape');
	await expect(opener).toBeFocused();
});

test('panels keep their spacing and scroll long content between the header and actions', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/overlays');
	const opener = page.getByRole('button', { name: 'Confirm', exact: true });
	await opener.press('Enter');
	const dialog = page.getByRole('dialog');
	const panel = dialog.locator('.sl-dialog-panel');
	const heading = dialog.locator('.sl-dialog-title');
	const body = dialog.locator('.sl-dialog-body');
	const actions = dialog.locator('.sl-dialog-actions');
	const cancel = dialog.getByRole('button', { name: 'Cancel' });
	await expect(panel).toHaveCSS('padding', '32px 32px 24px');
	await expect(panel).toHaveCSS('row-gap', '24px');
	await expect(actions).toHaveCSS('column-gap', '12px');
	await expect(actions).toHaveCSS('padding-top', '24px');
	await page.setViewportSize({ width: 320, height: 340 });
	await expect(panel).toHaveCSS('padding-bottom', '18px');
	await expect(actions).toHaveCSS('padding-top', '18px');
	await heading.evaluate((el) => (el.textContent = 'Delete ' + 'observation'.repeat(6) + '?'));
	await dialog
		.locator('.sl-dialog-message')
		.evaluate((el) => (el.textContent = 'Review before removing this entry. '.repeat(12)));
	const bounds = await body.evaluate((el) => ({
		width: el.clientWidth,
		scrollWidth: el.scrollWidth,
		height: el.clientHeight,
		scrollHeight: el.scrollHeight
	}));
	expect(bounds.scrollWidth).toBe(bounds.width);
	expect(bounds.scrollHeight).toBeGreaterThan(bounds.height);
	expect(
		await dialog.locator('.content').evaluate((el) => el.scrollHeight - el.clientHeight)
	).toBeLessThanOrEqual(1);
	await expect(heading).toBeInViewport({ ratio: 1 });
	await expect(cancel).toBeInViewport({ ratio: 1 });
	const beforeScroll = [await heading.boundingBox(), await actions.boundingBox()];
	expect(
		await body.evaluate((el) => {
			el.scrollTop = el.scrollHeight;
			return el.scrollTop;
		})
	).toBeGreaterThan(0);
	expect([await heading.boundingBox(), await actions.boundingBox()]).toEqual(beforeScroll);
	await cancel.click();
	await expect(dialog).toBeHidden();
	await expect(opener).toBeFocused();
});

test('file dialog requires a selection, fits long names and returns focus', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 600 });
	await visit(page, '/overlays');
	const opener = page.getByRole('button', { name: 'File', exact: true });
	await opener.press('Enter');
	const dialog = page.getByRole('dialog', { name: 'Attach observation log' });
	const attach = dialog.getByRole('button', { name: 'Attach', exact: true });
	await expect(attach).toBeDisabled();
	const name = 'observation-'.repeat(10) + 'log.csv';
	await dialog
		.locator('input[type="file"]')
		.setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.from('time,location') });
	await expect(attach).toBeEnabled();
	expect(
		await dialog.locator('.sl-dialog-body').evaluate((el) => el.scrollWidth - el.clientWidth)
	).toBe(0);
	await attach.press('Enter');
	await expect(page.getByTestId('dialog-result')).toHaveText(name);
	await expect(opener).toBeFocused();
});

test('custom dialog composes fields, submits from the form and resets on reopen', async ({
	page
}) => {
	await visit(page, '/overlays');
	const opener = page.getByRole('button', { name: 'Custom', exact: true });
	const dialog = page.getByRole('dialog', { name: 'New observation' });
	const name = dialog.getByRole('textbox', { name: 'Object name' });
	const save = dialog.getByRole('button', { name: 'Save' });
	const favorite = dialog.getByRole('checkbox', { name: 'Add to favorites' });
	const result = page.getByTestId('dialog-result');
	await opener.press('Enter');
	await expect(name).toBeFocused();
	await name.fill('   ');
	await expect(save).toBeDisabled();
	await name.fill('  Vega  ');
	await dialog.getByRole('button', { name: 'Object type Planet' }).click();
	await dialog.getByRole('menuitem', { name: 'Star', exact: true }).click();
	await dialog.getByLabel('Notes (optional)').fill('Clear skies');
	await favorite.check();
	await expect(save).toBeEnabled();
	await name.press('Enter');
	await expect(result).toHaveText('Vega · Star · Favorite · Clear skies');
	await expect(opener).toBeFocused();

	await opener.press('Enter');
	await expect(name).toHaveValue('');
	await expect(favorite).not.toBeChecked();
	await expect(dialog.getByRole('button', { name: 'Object type Planet' })).toBeVisible();
	await name.fill('Unsaved');
	await page.keyboard.press('Escape');
	await expect(result).toHaveText('observation cancelled');
	await expect(opener).toBeFocused();
	await opener.press('Enter');
	await expect(name).toHaveValue('');
	await dialog.getByRole('button', { name: 'Cancel' }).press('Enter');
	await expect(opener).toBeFocused();
});

test('custom dialog can scroll its form independently from its submit action', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.setViewportSize({ width: 320, height: 440 });
	await visit(page, '/overlays');
	await page.getByRole('button', { name: 'Custom', exact: true }).click();
	const dialog = page.getByRole('dialog', { name: 'New observation' });
	const body = dialog.locator('.sl-dialog-body');
	const save = dialog.getByRole('button', { name: 'Save' });
	await expect(save).toBeInViewport({ ratio: 1 });
	await dialog.getByRole('textbox', { name: 'Object name' }).fill('Jupiter');
	expect(await body.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
	const savePosition = await save.boundingBox();
	const favorite = dialog.getByRole('checkbox', { name: 'Add to favorites' });
	await favorite.focus();
	await expect(favorite).toBeInViewport({ ratio: 1 });
	expect(await body.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
	expect(await save.boundingBox()).toEqual(savePosition);
	await favorite.press('Space');
	await save.click();
	await expect(page.getByTestId('dialog-result')).toHaveText('Jupiter · Planet · Favorite');
});

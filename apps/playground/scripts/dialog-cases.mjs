export async function exerciseCases(page, name, inspect) {
	const fixture = page.locator('[data-css-fixture]');
	const dialog = fixture.getByRole('dialog');
	if (['CustomDialog', 'Drawer', 'Overlay'].includes(name)) {
		await dialog.waitFor();
		await page.keyboard.press('Escape');
		const guard = fixture.getByRole('alertdialog', { name: 'Discard unsaved changes?' });
		await guard.waitFor();
		await inspect('dirty dismissal confirmation');
		if (name !== 'CustomDialog') return;
		await guard.getByRole('button', { name: 'Keep editing' }).click();
		await dialog.getByRole('button', { name: 'Save' }).click();
	}
	if (name === 'FileDialog') {
		await dialog.locator('input[type="file"]').setInputFiles({
			name: 'report.txt',
			mimeType: 'text/plain',
			buffer: Buffer.from('Project observations')
		});
		await dialog.getByRole('button', { name: 'Attach' }).click();
	}
	if (name === 'SelectDialog') {
		const trigger = dialog.getByRole('button', { name: /^Options/ });
		await dialog.getByRole('button', { name: 'Cancel' }).focus();
		await trigger.hover();
		await inspect('select trigger hover');
		await trigger.press('ArrowDown');
		const option = dialog.getByRole('menuitem', { name: 'Earth' });
		await option.waitFor();
		await inspect('select menu with icon');
		await page.keyboard.press('Enter');
		await dialog.getByRole('button', { name: 'Confirm' }).click();
	}
	if (['CustomDialog', 'FileDialog', 'SelectDialog'].includes(name)) {
		await dialog.getByRole('alert').getByText('The project service is unavailable.').waitFor();
		await inspect('submission error');
	}
}

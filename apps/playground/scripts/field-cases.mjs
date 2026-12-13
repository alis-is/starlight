export async function exerciseCases(page, name, inspect) {
	const fixture = page.locator('[data-css-fixture]');
	if (name === 'FileInput') {
		await fixture.getByLabel('Upload a receipt', { exact: true }).setInputFiles({
			name: 'receipt.txt',
			mimeType: 'text/plain',
			buffer: Buffer.from('Order receipt')
		});
		await fixture.getByText('Uploaded', { exact: true }).waitFor();
		await inspect('uploaded file details');
		await fixture.getByRole('button', { name: 'Remove receipt.txt' }).hover();
		await inspect('file removal hover');
	}
	if (name === 'Input') {
		await fixture.getByRole('button', { name: 'Show password' }).focus();
		await page.keyboard.press('Shift');
		await inspect('password visibility button keyboard focus');
	}
	if (name === 'NumberInput') {
		await fixture
			.getByRole('button', { name: 'Increase value' })
			.and(fixture.locator('[aria-controls="audit-quantity"]'))
			.focus();
		await page.keyboard.press('Shift');
		await inspect('number stepper keyboard focus');
	}
	if (name === 'PinInput') {
		await fixture.getByRole('textbox', { name: 'Choose a security code' }).press('Control+a');
		await fixture.locator('.pin-cell.selected').first().waitFor();
		await inspect('selected code digits');
	}
	if (name === 'Calendar') {
		await fixture.getByRole('button', { name: 'Next month' }).click();
		await inspect('month navigation animation');
	}
	if (name === 'ColorPicker') {
		const trigger = fixture
			.getByRole('button', { name: 'Choose color' })
			.filter({ visible: true })
			.last();
		await trigger.focus();
		await page.keyboard.press('Shift');
		await inspect('color picker button keyboard focus');
		await trigger.press('Enter');
		await page.getByRole('dialog', { name: 'Choose color' }).waitFor();
		await inspect('color picker palette open');
	}
	if (name === 'Toggle') {
		await fixture.getByRole('switch', { name: 'Enable notifications' }).hover();
		await page.mouse.down();
		try {
			await inspect('switch pointer press');
		} finally {
			await page.mouse.up();
		}
	}
}

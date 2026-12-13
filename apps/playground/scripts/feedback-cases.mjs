export async function exerciseCases(page, name, inspect) {
	const fixture = page.locator('[data-css-fixture]');
	if (name === 'CopyButton') {
		await fixture.getByRole('button', { name: 'Copy reference' }).hover();
		await inspect('primary copy button hovered');
	} else if (name === 'Island') {
		const toggle = fixture.getByRole('button', { name: 'Toggle tools' });
		await toggle.press('Enter');
		await fixture.getByRole('button', { name: 'Toggle tools', expanded: true }).waitFor();
		await inspect('island expanded');
	} else if (name === 'Toaster') {
		const action = fixture.getByRole('button', { name: 'Retry connection' });
		await page.keyboard.press('Shift');
		await action.focus();
		await action.and(fixture.locator(':focus-visible')).waitFor();
		await inspect('toast action keyboard focus');
	} else if (name === 'Tooltip') {
		const trigger = fixture.getByRole('group');
		await page.keyboard.press('Shift');
		await trigger.focus();
		await fixture.getByRole('tooltip').waitFor();
		await inspect('passive tooltip keyboard focus');
	}
}

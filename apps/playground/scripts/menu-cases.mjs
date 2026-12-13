export async function exerciseCases(page, name, inspect) {
	const fixture = page.locator('[data-css-fixture]');
	if (name === 'NavMenu') {
		await fixture.getByRole('button', { name: 'Supplies' }).press('Enter');
		await inspect('expanded navigation');
		await fixture.getByRole('link', { name: 'Library' }).hover();
		await inspect('active navigation item hover');
	}
	if (name === 'SplitButton') {
		const primary = fixture.getByRole('button', { name: 'Add supply' });
		await primary.hover();
		await page.mouse.down();
		await inspect('split button pointer press');
		await page.mouse.up();
		await fixture.getByRole('button', { name: 'Add options' }).press('ArrowDown');
		await page.getByRole('menuitem', { name: 'Notebook' }).waitFor();
		await inspect('split button menu with icons');
	}
	if (!['Menu', 'Select', 'Combobox'].includes(name)) return;
	let search;
	if (name === 'Combobox') {
		search = fixture.getByRole('combobox', { name: 'Find supplies' });
		await search.press('Alt+ArrowDown');
	} else {
		const trigger = name === 'Menu' ? 'Menu' : /^Supplies/;
		await fixture.getByRole('button', { name: trigger }).press('ArrowDown');
		search = page.getByRole('combobox', { name: 'Search supplies' });
	}
	const option = page.getByRole('option', { name: 'Notebook' });
	await option.waitFor();
	await inspect('supply options with icons');
	await option.hover();
	await inspect('supply option hover');
	await search.fill('offline');
	const retry = page.getByRole('button', { name: 'Retry' });
	await retry.waitFor();
	await inspect('options failed to load');
	await retry.hover();
	await inspect('retry hover');
	if (name === 'Menu') {
		// Preserve the actual panel exit while settling the search field's styles.
		await page.addStyleTag({ content: '.menu-popover { transition-delay: 0s !important; }' });
		await search.press('Escape');
		await inspect('searchable menu closing');
	}
}

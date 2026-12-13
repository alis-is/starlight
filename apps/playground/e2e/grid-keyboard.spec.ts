import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('one tab stop leads to cell navigation and native sorting and selection controls', async ({
	page
}) => {
	await visit(page, '/data');

	const section = page.getByTestId('section-grid');
	const grid = section.getByRole('grid');
	const filter = section.getByRole('textbox', { name: 'Filter' });
	const selectAll = grid.getByRole('checkbox', { name: 'Select all rows' });
	const nameHeader = grid.getByRole('columnheader', { name: 'Name' });

	await filter.focus();
	await page.keyboard.press('Tab');
	await expect(selectAll).toBeFocused();
	await expect(grid.locator('[tabindex="0"]')).toHaveCount(1);

	await page.keyboard.press('ArrowRight');
	await expect(nameHeader.getByRole('button')).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');

	await page.keyboard.press('ArrowDown');
	await expect(grid.getByRole('gridcell', { name: 'Ada Lovelace' })).toBeFocused();
	await page.keyboard.press('End');
	await expect(grid.getByRole('gridcell', { name: '36', exact: true })).toBeFocused();
	await page.keyboard.press('ArrowDown');
	await expect(grid.getByRole('gridcell', { name: '41', exact: true })).toBeFocused();
	await page.keyboard.press('Home');
	const selectAlan = grid.getByRole('checkbox', { name: 'Select row 2' });
	await expect(selectAlan).toBeFocused();
	await page.keyboard.press('Space');
	await expect(selectAlan).toBeChecked();
	await expect(grid.getByRole('row', { selected: true })).toContainText('Alan Turing');

	await page.keyboard.press('Shift+Tab');
	await expect(filter).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(selectAlan).toBeFocused();

	await page.keyboard.press('Control+End');
	await expect(grid.getByRole('gridcell', { name: '101', exact: true })).toBeFocused();
	const position = await grid.evaluate((node) => {
		const header = node.querySelector('[role=row]')!;
		return {
			scrollTop: node.scrollTop,
			cellTop: document.activeElement!.getBoundingClientRect().top,
			headerBottom: header.getBoundingClientRect().bottom
		};
	});
	expect(position.scrollTop).toBeGreaterThan(0);
	expect(position.cellTop).toBeGreaterThanOrEqual(position.headerBottom - 1);
	await page.keyboard.press('Control+Home');
	await expect(selectAll).toBeFocused();
	await expect(grid.locator('[tabindex="0"]')).toHaveCount(1);
});

test('focus follows a retained row through sorting and recovers when filtering removes it', async ({
	page
}) => {
	await visit(page, '/data');

	const section = page.getByTestId('section-grid');
	const grid = section.getByRole('grid');
	const ada = grid.getByRole('gridcell', { name: 'Ada Lovelace' });
	const sortName = grid.getByRole('button', { name: 'Name' });

	await ada.focus();
	await sortName.evaluate((button: HTMLButtonElement) => {
		button.click();
		button.click();
	});
	await expect(grid.getByRole('row').last()).toContainText('Ada Lovelace');
	await expect(ada).toBeFocused();

	await section.getByRole('textbox', { name: 'Filter' }).evaluate((input: HTMLInputElement) => {
		input.value = 'Grace';
		input.dispatchEvent(new Event('input', { bubbles: true }));
	});
	await expect(grid.getByRole('checkbox', { name: 'Select all rows' })).toBeFocused();
	await page.keyboard.press('ArrowDown');
	await expect(
		grid.getByRole('row').filter({ hasText: 'Grace Hopper' }).getByRole('checkbox')
	).toBeFocused();
	await page.keyboard.press('ArrowRight');
	await expect(grid.getByRole('gridcell', { name: 'Grace Hopper' })).toBeFocused();
});

test('selection actions announce the count and return focus to the grid when cleared', async ({
	page
}) => {
	await visit(page, '/data');

	const section = page.getByTestId('section-grid');
	const grid = section.getByRole('grid');
	const actions = section.getByRole('group', { name: 'Selection actions' });
	const selectAll = grid.getByRole('checkbox', { name: 'Select all rows' });

	await expect(actions).toHaveCount(0);
	await selectAll.focus();
	await page.keyboard.press('Enter');
	await expect(section.getByRole('status')).toHaveText('4 selected');
	await expect(actions).toBeVisible();
	await page.keyboard.press('Tab');
	await expect(actions.getByRole('button', { name: 'Clear selection' })).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(actions).toHaveCount(0);
	await expect(section.getByRole('status')).toHaveText('0 selected');
	await expect(grid.getByRole('row', { selected: true })).toHaveCount(0);
	await expect(selectAll).toBeFocused();
});

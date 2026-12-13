import { visit } from './visit';
import { expect, test, type Page } from '@playwright/test';

async function openVirtualGrid(page: Page) {
	await visit(page, '/data');
	const section = page.getByTestId('section-grid');
	await section.getByRole('button', { name: 'Show 10,000 people' }).click();
	const grid = section.getByRole('grid');
	await expect(grid).toHaveAttribute('aria-rowcount', '10001');
	return { section, grid };
}

test('virtual scrolling renders a bounded window with a sticky header and shared columns', async ({
	page
}) => {
	await page.setViewportSize({ width: 430, height: 900 });
	const { grid } = await openVirtualGrid(page);
	const header = grid.getByRole('row').first();
	await expect(header).toHaveAttribute('aria-rowindex', '1');
	await expect(grid.getByRole('row').nth(1)).toHaveAttribute('aria-rowindex', '2');
	expect(await grid.getByRole('row').count()).toBeLessThan(20);

	await grid.evaluate((node) => {
		node.scrollTop = 220_000;
		node.scrollLeft = node.scrollWidth;
	});

	const row = grid.getByRole('row').filter({ hasText: 'Person 05001' });
	await expect(row).toHaveAttribute('aria-rowindex', '5002');
	expect(await grid.getByRole('row').count()).toBeLessThan(20);
	const geometry = await row.evaluate((node) => {
		const grid = node.parentElement!;
		const header = grid.firstElementChild!;
		const cellOffsets = Array.from(node.children, (cell, column) =>
			Math.abs(
				cell.getBoundingClientRect().left - header.children[column].getBoundingClientRect().left
			)
		);
		return {
			headerOffset: Math.abs(header.getBoundingClientRect().top - grid.getBoundingClientRect().top),
			rowOffset: Math.abs(node.getBoundingClientRect().top - header.getBoundingClientRect().bottom),
			rowHeight: node.getBoundingClientRect().height,
			scrollHeight: grid.scrollHeight,
			cellOffset: Math.max(...cellOffsets)
		};
	});
	expect(geometry.headerOffset).toBeLessThan(1);
	expect(geometry.rowOffset).toBeLessThan(1);
	expect(geometry.rowHeight).toBe(44);
	expect(geometry.scrollHeight).toBeGreaterThan(440_000);
	expect(geometry.cellOffset).toBeLessThan(1);
});

test('virtual navigation preserves a single tab stop and can focus unmounted rows', async ({
	page
}) => {
	const { grid } = await openVirtualGrid(page);
	const ada = grid.getByRole('gridcell', { name: 'Ada Lovelace' });
	await ada.focus();
	await grid.evaluate((node) => (node.scrollTop = 220_000));
	await expect(grid.getByRole('gridcell', { name: 'Person 05001' })).toBeVisible();
	await expect(ada).toBeFocused();
	await page.keyboard.press('ArrowDown');
	await expect(grid.getByRole('gridcell', { name: 'Alan Turing' })).toBeFocused();

	await page.keyboard.press('Control+End');
	const last = grid.getByRole('row').filter({ hasText: 'Person 10000' });
	await expect(last).toHaveAttribute('aria-rowindex', '10001');
	await expect(last.getByRole('gridcell', { name: '45', exact: true })).toBeFocused();
	await page.keyboard.press('Home');
	const selectLast = last.getByRole('checkbox', { name: 'Select row 10000' });
	await expect(selectLast).toBeFocused();
	await page.keyboard.press('Space');
	await expect(selectLast).toBeChecked();
	await page.keyboard.press('Control+Home');
	await expect(grid.getByRole('checkbox', { name: 'Select all rows' })).toBeFocused();
	await expect.poll(() => grid.evaluate((node) => node.scrollTop)).toBe(0);
	await expect(grid.locator('[tabindex="0"]')).toHaveCount(1);

	await page.keyboard.press('Control+End');
	await expect(selectLast).toBeChecked();
});

test('virtual sort and filter keep row identity and selection across the full dataset', async ({
	page
}) => {
	const { section, grid } = await openVirtualGrid(page);
	const ada = grid.getByRole('gridcell', { name: 'Ada Lovelace' });
	await ada.focus();
	await grid.getByRole('button', { name: 'Name' }).evaluate((button: HTMLButtonElement) => {
		button.click();
		button.click();
	});
	await expect(grid.getByRole('columnheader', { name: 'Name' })).toHaveAttribute(
		'aria-sort',
		'descending'
	);
	await expect(grid.getByRole('row').filter({ hasText: 'Ada Lovelace' })).toHaveAttribute(
		'aria-rowindex',
		'10001'
	);
	await expect(ada).toBeFocused();
	await expect.poll(() => grid.evaluate((node) => node.scrollTop)).toBeGreaterThan(430_000);

	const filter = section.getByRole('textbox', { name: 'Filter' });
	await filter.evaluate((input: HTMLInputElement) => {
		input.value = 'Ada';
		input.dispatchEvent(new Event('input', { bubbles: true }));
	});
	await expect(ada).toBeFocused();
	await expect(grid).toHaveAttribute('aria-rowcount', '2');

	await grid.getByRole('checkbox', { name: 'Select all rows' }).press('Enter');
	await expect(section.getByRole('status')).toHaveText('10000 selected');
	await expect(grid.getByRole('row', { selected: true })).toHaveCount(1);

	await filter.fill('Person 09999');
	await expect(grid.getByRole('row', { selected: true })).toContainText('Person 09999');
	await filter.fill('missing');
	await expect(grid.getByText('No matches')).toBeVisible();
	await expect(grid).toHaveAttribute('aria-rowcount', '2');
	await expect(grid.getByRole('row').last()).toHaveAttribute('aria-rowindex', '2');
});

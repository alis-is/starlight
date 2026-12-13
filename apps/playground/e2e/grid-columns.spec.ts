import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('column widths stay aligned when resized by pointer or keyboard', async ({ page }) => {
	await visit(page, '/examples?example=DataGrid');
	const grid = page.getByTestId('preview').getByRole('grid');
	const stock = grid.getByRole('columnheader', { name: 'In stock' });
	const handle = stock.getByRole('separator', { name: 'Resize In stock column' });
	const width = () => stock.evaluate((cell) => cell.getBoundingClientRect().width);
	await expect(handle).toBeVisible();
	const initial = await width();
	const bounds = (await handle.boundingBox())!;
	await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
	await page.mouse.down();
	await page.mouse.move(bounds.x + bounds.width / 2 + 40, bounds.y + bounds.height / 2, {
		steps: 4
	});
	await page.mouse.up();
	await expect.poll(width).toBeCloseTo(initial + 40, 0);
	expect(
		await grid
			.getByRole('row')
			.nth(1)
			.getByRole('gridcell')
			.nth(2)
			.evaluate((cell) => {
				return cell.getBoundingClientRect().width;
			})
	).toBeCloseTo(initial + 40, 0);
	await expect(stock).not.toHaveAttribute('aria-sort');
	await expect(
		grid.getByRole('columnheader', { name: 'Storage bin' }).getByRole('separator')
	).toHaveCount(0);

	const sort = stock.getByRole('button', { name: 'In stock' });
	await sort.press('F2');
	await expect(handle).toBeFocused();
	await page.keyboard.press('ArrowRight');
	await expect.poll(width).toBeCloseTo(initial + 50, 0);
	await expect(handle).toHaveAttribute('aria-valuenow', String(Math.round(initial + 50)));
	await page.keyboard.press('Shift+ArrowLeft');
	await expect.poll(width).toBeCloseTo(initial + 10, 0);
	await page.keyboard.press('Home');
	await expect.poll(width).toBeCloseTo(initial, 0);
	await page.keyboard.press('Escape');
	await expect(sort).toBeFocused();
	await expect(grid.locator('[tabindex="0"]')).toHaveCount(1);
	await page.keyboard.press('Enter');
	await expect(stock).toHaveAttribute('aria-sort', 'ascending');
});

test('supply and its selection checkbox stay visible while scrolling virtual rows on a narrow screen', async ({
	page
}) => {
	await page.setViewportSize({ width: 430, height: 900 });
	await visit(page, '/examples?example=DataGrid');
	const grid = page.getByTestId('preview').getByRole('grid');
	await expect(grid.getByRole('columnheader', { name: 'Supply' })).toBeVisible();
	await expect
		.poll(() => grid.evaluate((node) => node.scrollWidth - node.clientWidth))
		.toBeGreaterThan(0);
	await grid.evaluate((node) => {
		node.scrollTop = 4800;
		node.scrollLeft = node.scrollWidth;
	});
	const supply = grid.getByRole('gridcell', { name: 'Notebook 101', exact: true });
	await expect(supply).toBeVisible();
	const geometry = await supply.evaluate((cell) => {
		const row = cell.parentElement!;
		const grid = row.parentElement!;
		const header = grid.firstElementChild!;
		const initialLeft = grid.getBoundingClientRect().left;
		const checkbox = row.firstElementChild!.getBoundingClientRect();
		const pinned = cell.getBoundingClientRect();
		return {
			scrollLeft: grid.scrollLeft,
			checkboxOffset: checkbox.left - initialLeft,
			columnOffset: pinned.left - checkbox.right,
			headerOffset: pinned.left - header.children[1].getBoundingClientRect().left,
			lastVisible:
				row.lastElementChild!.getBoundingClientRect().right <=
				grid.getBoundingClientRect().right + 1
		};
	});
	expect(geometry.scrollLeft).toBeGreaterThan(0);
	expect(geometry.checkboxOffset).toBeCloseTo(0, 0);
	expect(geometry.columnOffset).toBeCloseTo(0, 0);
	expect(geometry.headerOffset).toBeCloseTo(0, 0);
	expect(geometry.lastVisible).toBe(true);

	const checkbox = grid.getByRole('checkbox', { name: 'Select row 101', exact: true });
	await checkbox.click();
	await expect(checkbox).toBeChecked();
});

test('filter feedback stays inside the grid viewport on a narrow screen', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 900 });
	await visit(page, '/examples?example=DataGrid');
	const preview = page.getByTestId('preview');
	const grid = preview.getByRole('grid');
	await preview.getByRole('textbox', { name: 'Filter supplies' }).fill('No such supply');
	const feedback = grid.getByRole('status');
	await expect(feedback).toContainText('No matches');

	await grid.evaluate((node) => (node.scrollLeft = node.scrollWidth));
	await expect
		.poll(() =>
			grid.evaluate((node) => {
				const viewport = node.getBoundingClientRect();
				const message = node.querySelector('[role="status"]')!.getBoundingClientRect();
				return {
					scrolled: node.scrollLeft > 0,
					withinViewport: message.left >= viewport.left && message.right <= viewport.right
				};
			})
		)
		.toEqual({ scrolled: true, withinViewport: true });
});

test('opt-in shortcuts move by a viewport and select rows across a filter', async ({ page }) => {
	await visit(page, '/examples?example=DataGrid');
	const preview = page.getByTestId('preview');
	const grid = preview.getByRole('grid');
	const initial = grid.getByRole('gridcell', { name: 'Notebook 1', exact: true });
	await initial.focus();
	await page.keyboard.press('PageDown');

	const focused = grid.locator('[tabindex="0"]');
	await expect(focused).toBeFocused();
	await expect
		.poll(() =>
			focused.evaluate((cell) => Number(cell.parentElement!.getAttribute('aria-rowindex')))
		)
		.toBeGreaterThan(3);
	await expect.poll(() => grid.evaluate((node) => node.scrollTop)).toBeGreaterThan(0);

	await page.keyboard.press('PageUp');
	await expect(initial).toBeFocused();
	const filter = preview.getByRole('textbox', { name: 'Filter supplies' });
	await filter.fill('Notebook 1');
	await grid.getByRole('button', { name: 'Supply' }).press('Control+a');
	await expect(grid.getByRole('checkbox', { name: 'Select all rows' })).toBeChecked();
	await filter.fill('Pencil 2');
	await expect(
		grid
			.getByRole('row')
			.filter({ has: page.getByRole('gridcell', { name: 'Pencil 2', exact: true }) })
			.getByRole('checkbox')
	).toBeChecked();
});

test('virtual rows grow with text and keep their scroll position in a narrow RTL grid', async ({
	page
}) => {
	await page.setViewportSize({ width: 320, height: 900 });
	await visit(page, '/examples?example=DataGrid&preview=1');
	const grid = page.getByTestId('preview').getByRole('grid');
	await expect(grid.getByRole('columnheader', { name: 'Supply' })).toBeVisible();
	const supply = page.getByRole('gridcell', { name: 'Notebook 51', exact: true });
	const row = grid.getByRole('row').filter({ has: supply });

	await grid.evaluate((element) => {
		element.dir = 'rtl';
		element.scrollTop = 50 * 48;
	});
	await expect(row).toHaveAttribute('aria-rowindex', '52');
	await page.addStyleTag({ content: 'html { font-size: 200% }' });
	await expect.poll(() => row.evaluate((element) => element.offsetHeight)).toBeGreaterThan(48);
	await expect
		.poll(() => row.evaluate((element) => element.parentElement!.scrollTop / element.offsetHeight))
		.toBeCloseTo(50, 0);
	expect(await grid.getByRole('row').count()).toBeLessThan(20);

	await supply.focus();
	await page.keyboard.press('ArrowLeft');
	const stock = row.getByRole('gridcell', { name: '30', exact: true });
	await expect(stock).toBeFocused();
	await expect(stock).toHaveCSS('font-variant-numeric', 'tabular-nums');

	await grid.scrollIntoViewIfNeeded();
	const geometry = await row.evaluate((element) => {
		const grid = element.parentElement!;
		grid.scrollLeft = -grid.scrollWidth;
		const endCell = element.lastElementChild!;
		const bounds = grid.getBoundingClientRect();
		const cell = endCell.getBoundingClientRect();
		const hit = document.elementFromPoint(
			Math.max(bounds.left, cell.left) + 2,
			cell.top + cell.height / 2
		);
		return { scrolled: grid.scrollLeft < 0, endCellExposed: endCell.contains(hit) };
	});
	expect(geometry).toEqual({ scrolled: true, endCellExposed: true });
});

test.describe('touch grid', () => {
	test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

	test('a resize divider leaves vertical panning available and rows are tappable', async ({
		page
	}) => {
		await visit(page, '/examples?example=DataGrid&preview=1');
		const grid = page.getByTestId('preview').getByRole('grid');
		const divider = grid.getByRole('separator', { name: 'Resize Supply column' });
		await expect(divider).toHaveCSS('touch-action', 'pan-y pinch-zoom');
		const checkbox = grid.getByRole('checkbox', { name: 'Select row 1', exact: true });
		const target = await checkbox.locator('xpath=ancestor::label').boundingBox();
		expect(target!.width).toBeGreaterThanOrEqual(44);
		expect(target!.height).toBeGreaterThanOrEqual(44);
		await checkbox.tap();
		await expect(checkbox).toBeChecked();
	});
});

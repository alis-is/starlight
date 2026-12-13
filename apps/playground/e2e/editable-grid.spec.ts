import { hydrated, visit } from './visit';
import { expect, test } from '@playwright/test';

const path = '/examples?example=EditableGrid';
const storageKey = 'starlight:data-grid:editable-inventory-v1';

test('column settings report a failed load while the grid stays interactive', async ({ page }) => {
	await visit(page, path);
	const preview = page.getByTestId('preview');
	const settings = preview.getByRole('group', { name: 'Column settings' });
	const columns = settings.getByRole('button', { name: 'Columns', exact: true });
	const quantity = preview.getByRole('columnheader', { name: 'Quantity' });
	await expect(columns).toBeEnabled();
	await expect(quantity.getByRole('separator')).toBeVisible();

	const { promise: waitForFailure, resolve: failRequest } = Promise.withResolvers<void>();
	await page.route('**/*', async (route) => {
		if (route.request().resourceType() !== 'script') return route.continue();
		await waitForFailure;
		await route.abort();
	});

	try {
		await columns.press('Enter');
		await expect(settings.getByRole('status')).toHaveText('Loading column settings…');
		await columns.press('Escape');
		await expect(settings.getByRole('status')).toHaveCount(0);
		await expect(columns).toBeFocused();
		await quantity.getByRole('button').press('Enter');
		await expect(quantity).toHaveAttribute('aria-sort', 'ascending');
		await columns.press('Enter');
		await expect(settings.getByRole('status')).toHaveText('Loading column settings…');
	} finally {
		failRequest();
	}

	await expect(settings.getByRole('alert')).toHaveText('Column settings could not be loaded.');
	await columns.press('Escape');
	await expect(columns).toBeFocused();
	await expect(columns).toHaveAttribute('aria-expanded', 'false');
});

test('column controls restore user visibility, order, and widths after reload', async ({
	page
}) => {
	await visit(page, path);
	const preview = page.getByTestId('preview');
	const grid = preview.getByRole('grid');
	const columns = preview.getByRole('button', { name: 'Columns', exact: true });
	const settings = preview.getByRole('group', { name: 'Column settings' });
	const quantity = grid.getByRole('columnheader', { name: 'Quantity' });
	const measure = () => quantity.evaluate((node) => node.getBoundingClientRect().width);
	const defaults = ['Selection', 'Supply', 'Quantity', 'Storage bin', 'Supplier'];
	const labels = () =>
		grid
			.getByRole('columnheader')
			.evaluateAll((headers) => headers.map((header) => header.getAttribute('aria-label')));
	await expect.poll(labels).toEqual(defaults);
	const initialWidth = await measure();
	await quantity.getByRole('button', { name: 'Quantity' }).press('F2');
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('Escape');
	await expect.poll(measure).toBeCloseTo(initialWidth + 10, 0);
	const handle = quantity.getByRole('separator', { name: 'Resize Quantity column' });
	const bounds = (await handle.boundingBox())!;
	const pointer = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
	await page.mouse.move(pointer.x, pointer.y);
	await page.mouse.down();
	await page.mouse.move(pointer.x + 24, pointer.y, { steps: 4 });
	await page.mouse.up();
	await expect.poll(measure).toBeCloseTo(initialWidth + 34, 0);

	await columns.press('Enter');
	await expect(settings.getByRole('checkbox', { name: 'Supply', exact: true })).toBeDisabled();
	await settings.getByRole('checkbox', { name: 'Supplier' }).press('Space');
	await expect(grid.getByRole('columnheader', { name: 'Supplier' })).toHaveCount(0);
	await settings.getByRole('button', { name: 'Move Storage bin up' }).press('Enter');
	const custom = ['Selection', 'Supply', 'Storage bin', 'Quantity'];
	await expect.poll(labels).toEqual(custom);
	await page.keyboard.press('Escape');
	await expect(columns).toBeFocused();
	await expect(columns).toHaveAttribute('aria-expanded', 'false');

	await page.reload();
	await hydrated(page);
	await expect.poll(labels).toEqual(custom);
	await expect.poll(measure).toBeCloseTo(initialWidth + 34, 0);
	await columns.click();
	await expect(settings.getByRole('checkbox', { name: 'Supplier' })).not.toBeChecked();
	await settings.getByRole('button', { name: 'Reset columns' }).click();
	await expect.poll(labels).toEqual(defaults);
	await expect.poll(measure).toBeCloseTo(initialWidth, 0);
	await page.reload();
	await hydrated(page);
	await expect.poll(labels).toEqual(defaults);
	await expect.poll(measure).toBeCloseTo(initialWidth, 0);
});

test('virtual grid edits validate, commit, and cancel with focus and selection intact', async ({
	page
}) => {
	await visit(page, path);
	const preview = page.getByTestId('preview');
	const grid = preview.getByRole('grid');
	const row = grid
		.getByRole('row')
		.filter({ has: page.getByRole('gridcell', { name: 'Notebook 1', exact: true }) });
	const checkbox = row.getByRole('checkbox');
	await checkbox.check();
	const quantity = row.getByRole('gridcell', { name: '10', exact: true });
	await quantity.press('Enter');
	const numberEditor = grid.getByRole('textbox', { name: 'Edit Quantity' });
	await expect(numberEditor).toBeFocused();
	await numberEditor.fill('-3');
	await page.keyboard.press('Enter');
	await expect(numberEditor).toHaveAttribute('aria-invalid', 'true');
	await expect(preview.getByRole('alert')).toHaveText('Enter a whole number of 0 or more.');
	await numberEditor.fill('47');
	await page.keyboard.press('Enter');
	const savedQuantity = row.getByRole('gridcell', { name: '47', exact: true });
	await expect(savedQuantity).toBeFocused();
	await expect(checkbox).toBeChecked();

	const bin = row.getByRole('gridcell', { name: 'A1', exact: true });
	await bin.dblclick();
	const binEditor = grid.getByRole('textbox', { name: 'Edit Storage bin' });
	await binEditor.fill('B4');
	await page.keyboard.press('Escape');
	await expect(bin).toBeFocused();
	await bin.press('F2');
	await binEditor.fill('C5');
	await page.keyboard.press('Tab');
	await expect(row.getByRole('gridcell', { name: 'C5', exact: true })).toBeVisible();
	await expect(grid.locator('[tabindex="0"]')).toHaveCount(1);
	await expect(grid.getByRole('textbox')).toHaveCount(0);
});

test('malformed preferences recover and stale column keys are ignored', async ({ page }) => {
	await page.addInitScript((key) => {
		if (sessionStorage.getItem('grid-preferences-test')) return;
		sessionStorage.setItem('grid-preferences-test', 'ready');
		localStorage.setItem(key, '{invalid');
	}, storageKey);
	await visit(page, path);
	const grid = page.getByTestId('preview').getByRole('grid');
	await expect(grid.getByRole('columnheader', { name: 'Supplier' })).toBeVisible();
	await page.evaluate((key) => {
		localStorage.setItem(
			key,
			JSON.stringify({
				version: 1,
				order: ['removed-column', 'bin', 'bin'],
				hidden: ['name', 'supplier', 'removed-column'],
				widths: { ':bin': -5 }
			})
		);
	}, storageKey);
	await page.reload();
	await hydrated(page);
	await expect(grid.getByRole('columnheader', { name: 'Storage bin' })).toBeVisible();
	await expect(grid.getByRole('columnheader', { name: 'Supply' })).toBeVisible();
	await expect(grid.getByRole('columnheader', { name: 'Supplier' })).toHaveCount(0);
	await expect(grid.getByRole('columnheader').nth(1)).toHaveAttribute('aria-label', 'Storage bin');
});

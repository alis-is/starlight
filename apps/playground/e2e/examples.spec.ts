import { visit } from './visit';
import { expect, test } from '@playwright/test';
import { compile } from 'svelte/compiler';

test('live examples generate valid Svelte and copy the displayed properties', async ({
	page,
	browserName,
	context
}) => {
	if (browserName === 'chromium')
		await context.grantPermissions(['clipboard-write', 'clipboard-read']);
	await visit(page, '/examples');

	const preview = page.getByTestId('preview');
	const code = page.locator('.code pre code');
	const label = 'Save "draft" {1} & <more>';
	await page.getByLabel('Label', { exact: true }).fill(label);
	const button = preview.getByRole('button', { name: label });
	await page.getByRole('button', { name: 'Variant primary' }).click();
	await page.getByRole('menuitem', { name: 'destructive' }).click();
	await expect(button).toBeEnabled();
	const before = await button.boundingBox();
	await page.getByLabel('Loading').check();
	await expect(button).toBeDisabled();
	await expect(button).toHaveAttribute('aria-busy', 'true');
	expect((await button.boundingBox())?.width).toBe(before?.width);
	await expect(code).toContainText('variant="destructive"');
	await expect(code).toContainText('loading');
	compile((await code.textContent())!, { filename: 'Example.svelte' });
	await page.getByRole('button', { name: 'Copy code' }).click();
	await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
	if (browserName === 'chromium')
		expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
			await code.textContent()
		);
	await page.getByRole('button', { name: 'Reset' }).click();
	await expect(preview.getByRole('button', { name: 'Save changes' })).toBeEnabled();
	for (const name of ['Input', 'Select', 'Spinner', 'EmptyState']) {
		await page.getByRole('tab', { name }).click();
		await expect(code).toContainText('<' + name);
		compile((await code.textContent())!, { filename: 'Example.svelte' });
	}
});

test('the password example keeps typed values out of the generated code', async ({ page }) => {
	await visit(page, '/examples');

	await page.getByRole('tab', { name: 'Password', exact: true }).click();
	const preview = page.getByTestId('preview');
	const password = preview.getByLabel('Password', { exact: true });
	const show = preview.getByRole('button', { name: 'Show password' });
	const code = page.locator('.code pre code');
	await expect(password).toHaveAttribute('type', 'password');
	await expect(code).toContainText('import { Input }');
	await expect(code).toContainText('type="password"');
	const initialCode = (await code.textContent())!;
	compile(initialCode, { filename: 'Example.svelte' });

	await password.fill('preview-only password');
	await show.click();
	await expect(password).toHaveAttribute('type', 'text');
	await expect(password).toHaveValue('preview-only password');
	expect(await code.textContent()).toBe(initialCode);

	await page.getByLabel('Visibility toggle').uncheck();
	await expect(preview.getByRole('button')).toHaveCount(0);
	await expect(password).toHaveAttribute('type', 'password');
	await expect(password).toHaveValue('preview-only password');
	await expect(code).toContainText('passwordToggle={false}');
	await page.getByLabel('Disabled').check();
	await expect(password).toBeDisabled();
	await expect(code).toContainText('disabled');
	await expect(code).not.toContainText('preview-only password');
	compile((await code.textContent())!, { filename: 'Example.svelte' });

	await page.getByRole('button', { name: 'Reset' }).click();
	await expect(password).toBeEnabled();
	await expect(password).toHaveValue('');
	await expect(password).toHaveAttribute('type', 'password');
	await expect(show).toBeVisible();
	expect(await code.textContent()).toBe(initialCode);
});

test('fields preserve focus and values and only show success for valid input', async ({ page }) => {
	await visit(page, '/forms');

	const name = page.getByLabel('Name', { exact: true });
	await name.fill('Sam');
	await page.getByRole('button', { name: 'Clear input' }).click();
	await expect(name).toBeFocused();
	await expect(name).toHaveValue('');
	await expect(page.getByTestId('name-value')).toHaveText('—');
	const password = page.getByLabel('Password', { exact: true });
	await password.fill('demo value');
	await page.getByRole('button', { name: 'Show password' }).press('Enter');
	await expect(password).toHaveAttribute('type', 'text');
	await page.getByRole('button', { name: 'Hide password' }).press('Space');
	await expect(password).toHaveAttribute('type', 'password');
	await expect(password).toHaveValue('demo value');
	const success = page.getByRole('img', { name: 'Success' });
	await page.getByLabel('Email', { exact: true }).fill('alex@example.com');
	await expect(success).toBeVisible();
	await page.getByLabel('Email', { exact: true }).fill('no');
	await expect(success).toHaveCount(0);
	await page.getByRole('button', { name: 'Edit', exact: true }).click();
	await expect(page.getByTestId('dialog-result')).toHaveText('edit');
});

test('grid stays aligned when scrolled and shows a useful empty state', async ({ page }) => {
	await visit(page, '/data');
	const grid = page.getByRole('grid');
	const header = grid.getByRole('columnheader', { name: 'Name' });
	await grid.scrollIntoViewIfNeeded();
	const initial = (await header.boundingBox())!;
	await grid.evaluate((element) => (element.scrollTop = element.scrollHeight));
	expect(await grid.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
	expect((await header.boundingBox())!.y).toBeCloseTo(initial.y);
	await header.getByRole('button').press('Enter');
	await expect(header).toHaveAttribute('aria-sort', 'ascending');
	await page.setViewportSize({ width: 375, height: 850 });
	await grid.evaluate((element) => (element.scrollLeft = 0));
	const row = grid.getByRole('row').nth(1);
	const checkbox = row.getByRole('checkbox');
	await expect(checkbox).toBeInViewport({ ratio: 1 });
	const cell = (await row.getByRole('gridcell').nth(1).boundingBox())!;
	expect(cell.x).toBeCloseTo((await header.boundingBox())!.x);
	expect(cell.x).toBeGreaterThanOrEqual(
		(await checkbox.boundingBox())!.x + (await checkbox.boundingBox())!.width
	);
	await page.getByLabel('Filter', { exact: true }).fill('not a person');
	await expect(grid.getByText('No matches')).toBeVisible();
	const empty = page.getByTestId('section-empty-state');
	await empty.scrollIntoViewIfNeeded();
	await empty.getByRole('button', { name: 'Track Saturn' }).click();
	await expect(empty.getByRole('listitem')).toContainText('Saturn');
	await empty.getByRole('button', { name: 'Remove item' }).click();
	await expect(empty.getByText('No objects tracked')).toBeVisible();
});

test('narrow pages keep scrolling inside components and skip the rail by keyboard', async ({
	page
}) => {
	await page.setViewportSize({ width: 320, height: 745 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/');
	await page.keyboard.press('Tab');
	await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('main')).toBeFocused();
	for (const path of [
		'examples',
		'forms',
		'data',
		'feedback',
		'layout',
		'overlays',
		'terminal',
		'about',
		''
	]) {
		await page
			.locator('nav a[href="/' + path + '"]')
			.first()
			.click();
		await page.waitForURL('**/' + path);
		expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(320);
	}
});

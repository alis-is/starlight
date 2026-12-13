import { hydrated, visit } from './visit';
import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

test('each lazy example renders with the exact source available to copy', async ({
	page,
	browserName
}) => {
	test.skip(browserName !== 'chromium', 'Check the full source catalog once.');
	test.setTimeout(60_000);
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await page.setViewportSize({ width: 360, height: 720 });
	await visit(page, '/examples');
	const browse = page.getByRole('button', { name: /^Browse examples/ });
	const directory = new URL('../src/lib/samples/', import.meta.url);
	for (const file of readdirSync(directory).filter((file) => file.endsWith('.svelte'))) {
		const name = file.slice(0, -7);
		await browse.press('Enter');
		await page.getByRole('combobox', { name: 'Search Browse examples' }).fill(name);
		await page.getByRole('option', { name, exact: true }).click();
		await expect(
			page
				.getByRole('tablist', { name: 'Component' })
				.getByRole('tab', { selected: true, name, exact: true })
		).toBeInViewport();
		await expect(page.getByTestId('preview')).toBeVisible();
		await expect(page.locator('.code pre code'), name).toHaveJSProperty(
			'textContent',
			readFileSync(new URL(file, directory), 'utf8')
		);
		expect(await page.evaluate(() => document.documentElement.scrollWidth), name).toBe(360);
		expect(errors, name).toEqual([]);
	}
});

test('example search opens a working asynchronous confirmation', async ({ page }) => {
	await page.clock.install();
	await visit(page, '/examples');

	await page.getByRole('button', { name: /^Browse examples/ }).press('ArrowDown');
	const search = page.getByRole('combobox', { name: 'Search Browse examples' });
	await search.fill('confirmdialog');
	await search.press('Enter');
	const preview = page.getByTestId('preview');
	await preview.getByRole('button', { name: 'Archive project' }).press('Enter');
	const dialog = page.getByRole('dialog', { name: 'Archive project?' });
	await dialog.getByRole('button', { name: 'Archive' }).press('Enter');
	await expect(dialog.getByRole('status')).toHaveText('Submitting…');
	await page.clock.fastForward(850);
	await expect(dialog.getByRole('status')).toHaveText('Done');
	await page.clock.fastForward(700);
	await expect(preview.getByRole('status')).toHaveText('Project archived');
	await page.getByRole('button', { name: 'Reset' }).click();
	await expect(preview.getByRole('status')).toHaveCount(0);
});

test('example links survive reload and browser history while properties stay local', async ({
	page
}) => {
	const browse = page.getByRole('button', { name: /^Browse examples/ });
	const tabs = page.getByRole('tablist', { name: 'Component' });
	const preview = page.getByTestId('preview');
	const code = page.locator('.code pre code');
	await visit(page, '/examples?example=ConfirmDialog&from=docs#content');
	const confirm = tabs.getByRole('tab', { name: 'ConfirmDialog', selected: true });
	await expect(confirm).toBeVisible();
	await expect(preview.getByRole('button', { name: 'Archive project' })).toBeVisible();
	await expect(code).toContainText('<ConfirmDialog');
	await page.reload();
	await hydrated(page);
	await expect(browse).toHaveAccessibleName('Browse examples ConfirmDialog');
	await expect(confirm).toBeVisible();
	await expect(preview.getByRole('button', { name: 'Archive project' })).toBeVisible();

	await confirm.press('ArrowLeft');
	await expect(page).toHaveURL(/\?example=CustomDialog&from=docs#content$/);
	const custom = tabs.getByRole('tab', { name: 'CustomDialog', selected: true });
	await expect(custom).toBeFocused();
	await expect(browse).toHaveAccessibleName('Browse examples CustomDialog');
	await expect(preview.getByRole('button', { name: 'Create project' })).toBeVisible();

	await browse.press('ArrowDown');
	const search = page.getByRole('combobox', { name: 'Search Browse examples' });
	await search.fill('Password');
	await search.press('Enter');
	const passwordUrl = /\?example=Password&from=docs#content$/;
	await expect(page).toHaveURL(passwordUrl);
	await expect(browse).toBeFocused();
	const password = tabs.getByRole('tab', { name: 'Password', selected: true });
	await expect(password).toBeVisible();
	await page.getByRole('textbox', { name: 'Label', exact: true }).fill('Private field name');
	await preview.getByLabel('Private field name', { exact: true }).fill('Private value');
	await expect(page).toHaveURL(passwordUrl);

	await page.goBack();
	await hydrated(page);
	await expect(page).toHaveURL(/\?example=CustomDialog&from=docs#content$/);
	await expect(custom).toBeVisible();
	await expect(browse).toHaveAccessibleName('Browse examples CustomDialog');
	await expect(code).toContainText('<CustomDialog');
	await page.goForward();
	await expect(page).toHaveURL(passwordUrl);
	await expect(password).toBeVisible();
	await expect(browse).toHaveAccessibleName('Browse examples Password');
	await expect(code).toContainText('type="password"');
});

test('an unknown example link falls back to Button', async ({ page }) => {
	await visit(page, '/examples?example=constructor');
	await expect(page.getByRole('button', { name: 'Browse examples Button' })).toBeVisible();
	await expect(page.getByRole('tab', { name: 'Button', selected: true })).toBeVisible();
	await expect(
		page.getByTestId('preview').getByRole('button', { name: 'Save changes' })
	).toBeVisible();
	await expect(page.locator('.code pre code')).toContainText('<Button');
	await page.getByRole('tab', { name: 'Input', exact: true }).click();
	await expect(page).toHaveURL(/\?example=Input$/);
});

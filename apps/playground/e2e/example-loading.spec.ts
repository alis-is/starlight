import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { watchChunks } from './chunks';
import { visit } from './visit';

test('standalone previews skip the workbench and stay interactive while source loads', async ({
	page
}) => {
	const chunk = watchChunks(page);
	const rawSource = chunk('src/lib/samples/Form.svelte?raw');
	const workbench = chunk('src/lib/ExampleWorkbench.svelte');
	const defaultApi = chunk('virtual:starlight-api/Button');

	let releaseSource!: () => void;
	const sourceReady = new Promise<void>((resolve) => (releaseSource = resolve));
	await page.route('**/' + rawSource.file, async (route) => {
		await sourceReady;
		await route.continue();
	});

	try {
		await visit(page, '/examples?example=Form&preview=1');
		const form = page.getByTestId('preview').getByRole('form', { name: 'Create workspace' });
		await expect(form).toBeVisible();
		expect(workbench.count()).toBe(0);
		expect(rawSource.count()).toBe(0);
		expect(defaultApi.count()).toBe(0);

		await page.getByRole('button', { name: 'Back to examples' }).click();
		await expect(page).toHaveURL(/examples\?example=Form$/);
		await expect(page.getByText('Loading Svelte source…')).toBeVisible();
		await form.getByLabel('Workspace address').fill('northstar');
		await expect(form.getByRole('status', { name: 'Workspace result' })).toHaveText(
			'Unsaved changes'
		);
		expect(defaultApi.count()).toBe(0);
	} finally {
		releaseSource();
	}

	const expectedSource = await readFile(
		new URL('../src/lib/samples/Form.svelte', import.meta.url),
		'utf8'
	);
	await expect(page.locator('.code pre code')).toHaveJSProperty('textContent', expectedSource);
});

import { visit } from './visit';
import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

test('a drawer restores focus as its menu and nested dialog close', async ({ page }) => {
	await page.setViewportSize({ width: 1000, height: 680 });
	await visit(page, '/examples?example=Drawer&preview=1');
	const opener = page.getByRole('button', { name: 'Open filters' });
	await opener.press('Enter');
	const drawer = page.getByRole('dialog', { name: 'Observation filters' });
	const panel = drawer.locator('.sl-drawer');
	await expect(panel).toBeVisible();
	const desktop = (await panel.boundingBox())!;
	expect(desktop.x).toBeGreaterThan(0);
	expect(desktop.x + desktop.width).toBeCloseTo(1000);
	expect(desktop.height).toBeCloseTo(680);

	const region = drawer.getByRole('button', { name: /Region/ });
	await region.press('Enter');
	const option = drawer.getByRole('menuitem', { name: 'Southern sky' });
	await expect(option).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(option).toBeHidden();
	await expect(region).toBeFocused();

	const details = drawer.getByRole('button', { name: 'Filter details' });
	await details.press('Enter');
	const popover = page.getByRole('dialog', { name: 'Filter details' });
	await popover.getByLabel('Filter name').fill('Winter observations');
	await page.keyboard.press('Escape');
	await expect(popover).toBeHidden();
	await expect(details).toBeFocused();
	await expect(drawer).toBeVisible();

	const reset = drawer.getByRole('button', { name: 'Reset filters' });
	await reset.press('Enter');
	const confirm = page.getByRole('dialog', { name: 'Reset filters?' });
	await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(confirm).toBeHidden();
	await expect(reset).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(drawer).toBeHidden();
	await expect(opener).toBeFocused();

	await opener.press('Enter');
	await reset.press('Enter');
	await expect(confirm).toBeVisible();
	await page
		.locator('dialog[data-placement="end"]')
		.evaluate((node: HTMLDialogElement) => node.close());
	await expect(confirm).toBeHidden();
	await expect(drawer).toBeHidden();
	await expect(opener).toBeFocused();

	await page.setViewportSize({ width: 375, height: 680 });
	await opener.press('Enter');
	await expect(panel).toBeVisible();
	const mobile = (await panel.boundingBox())!;
	expect(mobile.x).toBeCloseTo(0);
	expect(mobile.width).toBeCloseTo(375);
	expect(mobile.y).toBeGreaterThan(0);
	expect(mobile.y + mobile.height).toBeCloseTo(680);
	await details.press('Enter');
	await expect(popover).toBeVisible();
	await page
		.locator('dialog[data-placement="end"]')
		.evaluate((node: HTMLDialogElement) => node.close());
	await expect(popover).toBeHidden();
	await expect(drawer).toBeHidden();
	await expect(opener).toBeFocused();
	await opener.press('Enter');
	await expect(details).toHaveAttribute('aria-expanded', 'false');
	await drawer.getByRole('button', { name: 'Cancel' }).press('Enter');
});

test('a dirty dialog preserves the draft until discard is confirmed', async ({ page }) => {
	await visit(page, '/examples?example=GuardedDialog&preview=1');
	const opener = page.getByRole('button', { name: 'Edit collection' });
	const parent = page.getByRole('dialog', { name: 'Edit collection' });
	const field = parent.getByLabel('Collection title');
	const guard = page.getByRole('alertdialog', { name: 'Discard unsaved changes?' });

	await opener.press('Enter');
	await page.keyboard.press('Escape');
	await expect(opener).toBeFocused();
	await expect(guard).toBeHidden();

	await opener.press('Enter');
	await field.fill('New draft');
	await page.keyboard.press('Escape');
	await expect(guard.getByRole('button', { name: 'Keep editing' })).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(field).toBeFocused();
	await expect(field).toHaveValue('New draft');

	await parent.getByRole('button', { name: 'Dismiss' }).press('Enter');
	await guard.getByRole('button', { name: 'Keep editing' }).press('Enter');
	await expect(parent.getByRole('button', { name: 'Dismiss' })).toBeFocused();
	await parent.getByRole('button', { name: 'Cancel' }).press('Enter');
	await guard.getByRole('button', { name: 'Discard changes' }).press('Enter');
	await expect(parent).toBeHidden();
	await expect(opener).toBeFocused();

	await opener.press('Enter');
	await expect(field).toHaveValue('Winter observations');
	await field.fill('Spring observations');
	await field.press('Enter');
	await expect(parent).toBeHidden();
	await expect(guard).toBeHidden();
	await expect(page.getByRole('status')).toHaveText('Spring observations');
});

const png =
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf2sAAAAASUVORK5CYII=';

test('file drops validate each item and preserve external form submission and reset', async ({
	page
}) => {
	await page.clock.install();
	await visit(page, '/examples?example=FileUpload&preview=1');
	const input = page.locator('input[type="file"]');
	const area = input.locator('..');
	await expect(input).toBeAttached();
	await area.evaluate((target, png) => {
		const transfer = new DataTransfer();
		const image = Uint8Array.from(atob(png), (byte) => byte.charCodeAt(0));
		for (const name of ['moon.png', 'mars.png', 'earth.png', 'jupiter.png']) {
			transfer.items.add(new File([image], name, { type: 'image/png' }));
		}
		transfer.items.add(new File(['log'], 'notes.txt', { type: 'text/plain' }));
		transfer.items.add(
			new File([new Uint8Array(2_000_001)], 'oversize.png', { type: 'image/png' })
		);
		target.dispatchEvent(
			new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer })
		);
	}, png);

	await expect(area.getByText('3 files selected')).toBeVisible();
	await expect(area.getByText('jupiter.png exceeds the selection limit of 3.')).toBeVisible();
	await expect(area.getByText('notes.txt is an unsupported file type.')).toBeVisible();
	await expect(area.getByText(/oversize.png is larger/)).toBeVisible();
	await expect(area.locator('img[src^="blob:"]')).toHaveCount(3);
	await page.clock.runFor(175);
	const progress = area.getByRole('progressbar', { name: 'Uploading moon.png' });
	expect(Number(await progress.getAttribute('value'))).toBeGreaterThan(0);
	await page.clock.runFor(700);
	await expect(area.getByText('Uploaded', { exact: true })).toHaveCount(3);

	await area.getByRole('button', { name: 'Remove mars.png' }).press('Enter');
	await expect(area.getByRole('button', { name: 'Remove earth.png' })).toBeFocused();
	await page.getByRole('button', { name: 'Submit attachments' }).click();
	await expect(page.getByText('moon.png, earth.png')).toBeVisible();
	await page.getByRole('button', { name: 'Reset', exact: true }).click();
	await page.clock.runFor(20);
	await expect(input).toHaveValue('');
	await expect(area.locator('img')).toHaveCount(0);
	await expect(page.getByText('moon.png, earth.png')).toBeHidden();
});

test('an upload can retry after a failure and reset clears pending progress', async ({ page }) => {
	await page.clock.install();
	await visit(page, '/examples?example=FileUpload&preview=1');
	const input = page.locator('input[type="file"]');
	const failure = page.getByRole('checkbox', { name: 'Simulate an upload failure' });
	await failure.check();
	await input.setInputFiles({
		name: 'moon.png',
		mimeType: 'image/png',
		buffer: Buffer.from(png, 'base64')
	});
	await page.clock.runFor(1000);
	await expect(page.getByText('Upload failed for moon.png.')).toBeVisible();
	await failure.uncheck();
	await page.getByRole('button', { name: 'Retry uploading moon.png' }).click();
	await page.clock.runFor(1000);
	await expect(page.getByText('Uploaded', { exact: true })).toBeVisible();

	await input.setInputFiles({
		name: 'mars.png',
		mimeType: 'image/png',
		buffer: Buffer.from(png, 'base64')
	});
	await expect(page.getByRole('progressbar', { name: 'Uploading mars.png' })).toBeVisible();
	await page.getByRole('button', { name: 'Reset', exact: true }).click();
	await page.clock.runFor(1000);
	await expect(input).toHaveValue('');
	await expect(page.getByRole('progressbar', { name: 'Uploading mars.png' })).toBeHidden();
	await expect(page.getByText('Uploaded', { exact: true })).toBeHidden();
});

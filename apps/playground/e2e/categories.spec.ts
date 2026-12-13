import { readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { catalog } from '../src/lib/catalog';
import { watchChunks } from './chunks';
import { visit } from './visit';

test.use({ reducedMotion: 'reduce', viewport: { width: 375, height: 680 } });

test('category pages render every public component and example as you browse', async ({
	page,
	browserName
}) => {
	test.skip(browserName !== 'chromium', 'Walk the complete catalog once.');
	test.setTimeout(60_000);
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await visit(page, '/');
	const cards = page.locator('.cards a');
	const paths = await cards.evaluateAll((links) =>
		links.map((link) => new URL((link as HTMLAnchorElement).href).pathname)
	);
	const seen = new Set<string>();
	for (const path of paths) {
		await visit(page, path);
		const label = await page.locator('main h1').innerText();
		await expect(
			page
				.getByRole('navigation', { name: 'Starlight' })
				.getByRole('link', { name: label, exact: true })
		).toHaveAttribute('aria-current', 'page');
		const sections = page.locator('.demo-page > section');
		expect(await sections.count(), path).toBeGreaterThan(0);
		for (const section of await sections.all()) {
			await section.scrollIntoViewIfNeeded();
			await expect(section.locator(':scope > .placeholder')).toHaveCount(0);
			await expect(section.locator(':scope > header + :not([role="alert"])').first()).toBeVisible();
			for (const link of await section.locator(':scope > header [data-example]').all()) {
				const name = (await link.getAttribute('data-example'))!;
				await expect(link).toHaveAttribute('href', '/examples?example=' + name);
				seen.add(name);
			}
			expect(errors, path).toEqual([]);
		}
		expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(375);
	}
	const components = ['components', 'dialogs'].flatMap((dir) =>
		readdirSync(new URL('../../../src/lib/' + dir + '/', import.meta.url))
			.filter((file) => file.endsWith('.svelte'))
			.map((file) => {
				const name = file.slice(0, -7);
				return dir === 'dialogs' && name !== 'Overlay' ? name + 'Dialog' : name;
			})
	);
	expect(components.filter((name) => !seen.has(name))).toEqual([]);
	expect([...seen].sort()).toEqual(catalog.map((item) => item.value).sort());
});

test('offscreen examples wait for the viewport and retain their state after scrolling away', async ({
	page
}) => {
	const chunk = watchChunks(page);
	const range = chunk('src/lib/samples/TimeRangePicker.svelte');
	await visit(page, '/dates');
	await expect(page.locator('#Calendar [role="grid"]').first()).toBeVisible();
	const last = page.locator('#TimeRangePicker');
	await expect(last.locator('.placeholder')).toBeAttached();
	expect(range.count()).toBe(0);
	await page.locator('#Calendar').getByRole('button', { name: 'Save arrival' }).click();
	const first = page.locator('#Calendar [role="grid"]').first();
	const submitted = page.locator('#Calendar').getByRole('status', { name: 'Submitted date' });
	await expect(submitted).toHaveText('2026-06-15');
	await last.scrollIntoViewIfNeeded();
	await expect(last.getByRole('button', { name: 'Save quiet hours' })).toBeVisible();
	await first.scrollIntoViewIfNeeded();
	await expect(submitted).toHaveText('2026-06-15');
	await last.scrollIntoViewIfNeeded();
	expect(range.count()).toBe(1);
});

test('keyboard navigation and deep links reveal deferred examples', async ({ page }) => {
	await visit(page, '/workflows');
	const last = page.locator('#LocaleProvider');
	await expect(last.locator('.placeholder')).toBeAttached();
	const link = last.getByRole('link');
	await link.focus();
	await expect(last.locator('.sample')).toBeVisible();
	await link.press('Enter');
	await expect(page).toHaveURL(/examples\?example=LocaleProvider$/);
	await expect(page.getByTestId('preview')).toBeVisible();
	await visit(page, '/workflows#ReservationForm');
	await expect(page.locator('#ReservationForm form')).toBeVisible();
});

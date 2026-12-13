import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('split panes resize within bounds with keys and a captured pointer in RTL', async ({
	page
}) => {
	await visit(page, '/examples?example=SplitPane&preview=1');
	const browser = page.getByRole('separator', { name: 'Resize observation browser' });
	const notes = page.getByRole('separator', { name: 'Resize observation notes' });

	await expect(browser).toHaveAttribute('aria-orientation', 'vertical');
	await expect(browser).toHaveAttribute('aria-valuenow', '35');
	await expect(browser).toHaveAttribute('aria-valuetext', '35%');
	await browser.press('ArrowRight');
	await expect(browser).toHaveAttribute('aria-valuenow', '40');
	await browser.press('Home');
	await expect(browser).toHaveAttribute('aria-valuenow', '20');
	await browser.press('ArrowLeft');
	await expect(browser).toHaveAttribute('aria-valuenow', '20');
	await browser.press('End');
	await expect(browser).toHaveAttribute('aria-valuenow', '75');

	await expect(notes).toHaveAttribute('aria-orientation', 'horizontal');
	await notes.press('ArrowDown');
	await expect(notes).toHaveAttribute('aria-valuenow', '65');
	await notes.press('ArrowLeft');
	await expect(notes).toHaveAttribute('aria-valuenow', '65');

	await page.locator('.workspace').evaluate((element) => element.setAttribute('dir', 'rtl'));
	await browser.press('Home');
	await browser.press('ArrowLeft');
	await expect(browser).toHaveAttribute('aria-valuenow', '25');

	const handle = (await browser.boundingBox())!;
	await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
	await page.mouse.down();
	try {
		await page.mouse.move(0, handle.y + handle.height / 2, { steps: 4 });
		await expect(browser).toHaveAttribute('aria-valuenow', '75');
		await expect(browser).toBeFocused();
	} finally {
		await page.mouse.up();
	}

	await page.getByRole('button', { name: 'Tycho' }).click();
	await expect(
		page.getByText('The brightest rays are visible across the southern highlands.')
	).toBeVisible();
});

test('scroll indicators track both axes and the viewport stays keyboard accessible', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/examples?example=ScrollArea&preview=1');
	const area = page.getByRole('region', { name: 'Telescope schedule' });
	const root = page.locator('.sl-scroll-area');
	const firstRow = area.getByRole('row', { name: /Vega/ });
	await expect(firstRow).toBeVisible();
	await expect(area).toHaveAttribute('tabindex', '0');
	await expect(root.locator('.block-start')).not.toHaveClass(/visible/);
	await expect(root.locator('.block-end')).toHaveClass(/visible/);
	await expect(root.locator('.inline-start')).not.toHaveClass(/visible/);
	await expect(root.locator('.inline-end')).toHaveClass(/visible/);

	await area.press('End');
	await expect(root.locator('.block-start')).toHaveClass(/visible/);
	await expect(root.locator('.block-end')).not.toHaveClass(/visible/);
	await expect(area).toBeFocused();
	await expect(root.locator('.block-start')).toHaveCSS('transition-duration', '0s');
	await root.evaluate((element) => element.setAttribute('dir', 'rtl'));
	await area.evaluate((element) => {
		element.scrollLeft = element.clientWidth - element.scrollWidth;
	});
	await expect(root.locator('.inline-start')).toHaveClass(/visible/);
	await expect(root.locator('.inline-end')).not.toHaveClass(/visible/);

	await area.locator('table').evaluate((table) => table.remove());
	await expect(area).toHaveAttribute('tabindex', '-1');
	await expect(root.locator('.edge.visible')).toHaveCount(0);
});

test('activity and metrics preserve semantics and locale formatting', async ({ page }) => {
	await visit(page, '/examples?example=Timeline&preview=1');
	const activity = page.getByRole('list', { name: 'Observation activity' });
	const events = activity.getByRole('listitem');
	await expect(events).toHaveCount(3);
	await expect(events.first().locator('time')).toHaveAttribute('datetime', '2026-03-26');
	await expect(events.first().locator('time')).toHaveText('26 Mar 2026');
	await expect(events.nth(1).locator('time')).toContainText('26 Mar 2026');
	await expect(events.nth(1).locator('time')).toContainText('20:30');
	await expect(events.nth(1)).toContainText('Warning');

	await visit(page, '/examples?example=Stat&preview=1');
	const archived = page.locator('dl').filter({ hasText: 'Exposures archived' });
	await expect(archived.locator('dt')).toHaveText('Exposures archived');
	await expect(archived.locator('dd')).toContainText('8.426');
	await expect(page.getByText(/98,6\s*%/)).toBeVisible();
	const latency = page.locator('dl').filter({ hasText: 'Median frame time' });
	await expect(latency.locator('dd')).toContainText('19 ms');
	await expect(latency.locator('[data-tone="positive"]')).toContainText('Down');
});

test('the copy button keeps focus, animates success, recovers from rejection and clears feedback', async ({
	page
}) => {
	await page.clock.install();
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'clipboard', {
			value: {
				async writeText(value: string) {
					if (sessionStorage.getItem('rejectCopy'))
						throw new DOMException('Denied', 'NotAllowedError');
					sessionStorage.setItem('copiedValue', value);
				}
			}
		});
	});
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await visit(page, '/examples?example=CopyButton&preview=1');
	const copy = page.getByRole('button', { name: 'Copy ID' });
	const content = copy.locator('.button-content');
	const message = page.getByRole('status');
	await copy.evaluate((element) => element.style.setProperty('--sl-duration', '1200ms'));

	await expect(content).toHaveCSS('opacity', '1');
	await copy.press('Space');
	await expect(message).toHaveText('Observation ID copied');
	await expect(copy).toBeFocused();
	await expect(copy).toHaveClass(/success/);
	await expect
		.poll(() => content.evaluate((element) => element.getAnimations().length))
		.toBeGreaterThan(0);
	expect(await page.evaluate(() => sessionStorage.getItem('copiedValue'))).toBe('OBS-2026-0318');
	await page.clock.runFor(1900);
	await expect(message).toBeEmpty();

	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.evaluate(() => sessionStorage.setItem('rejectCopy', 'true'));
	await copy.press('Enter');
	await expect(message).toHaveText('Could not copy to clipboard');
	await expect(copy).toHaveClass(/failure/);
	await expect(copy).toBeFocused();
	await expect(content).toHaveCSS('transition-duration', '0s');

	await page.evaluate(() => sessionStorage.removeItem('rejectCopy'));
	await copy.press('Enter');
	await expect(message).toHaveText('Observation ID copied');
});

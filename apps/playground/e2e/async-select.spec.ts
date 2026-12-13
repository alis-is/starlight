import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('Select windows remote results and ignores a slow previous search', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/examples?example=AsyncSelect');
	const trigger = page.getByRole('button', { name: 'Projects Choose projects' });
	const search = page.getByRole('combobox', { name: 'Search Projects' });
	const list = page.getByRole('listbox', { name: 'Options' });
	const status = page.locator('.menu-popover').getByRole('status');
	await trigger.press('ArrowDown');
	await expect(search).toBeFocused();
	await expect(page.getByRole('option', { name: 'Atlas Web' })).toBeVisible();
	await expect(status).toHaveText('2004 options');
	expect(await list.getByRole('option').count()).toBeLessThan(80);

	await search.press('ArrowUp');
	const last = list.getByRole('option', { name: 'Project 2000' });
	await expect(last).toBeInViewport();
	await expect(search).toHaveAttribute('aria-activedescendant', (await last.getAttribute('id'))!);

	// A density change or delayed row measurement must keep the keyboard target visible.
	await list.evaluate((node) => node.style.setProperty('--sl-control-height', '52px'));
	await expect(last).toHaveCSS('height', '52px');
	await expect(last).toBeInViewport();

	await page.clock.install();
	await search.fill('a');
	await expect(list).toHaveAttribute('aria-busy', 'true');
	await expect(status).toHaveText('Loading options…');
	await search.fill('zephyr');
	await page.clock.fastForward(300);
	await expect(list.getByRole('option', { name: 'Zephyr Research' })).toBeVisible();
	await expect(status).toHaveText('2 options');
	await page.clock.fastForward(1000);
	await expect(list.getByRole('option', { name: 'Atlas Web' })).toHaveCount(0);
	await expect(list.getByRole('option', { name: 'Zephyr Research' })).toBeVisible();
	await search.press('Escape');
	await expect(trigger).toBeFocused();
	await expect(list).toHaveCount(0);
});

test.describe('remote options on a narrow touch screen', () => {
	test.use({ hasTouch: true, viewport: { width: 320, height: 660 } });

	test('scrolling preserves the keyboard target and search focus', async ({
		browserName,
		page
	}) => {
		test.skip(browserName !== 'chromium', 'Native touch input uses the Chrome DevTools Protocol.');
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await visit(page, '/examples?example=AsyncSelect');
		const trigger = page.getByRole('button', { name: 'Projects Choose projects' });
		const search = page.getByRole('combobox', { name: 'Search Projects' });
		const list = page.getByRole('listbox', { name: 'Options' });
		const first = list.getByRole('option', { name: 'Atlas Web' });
		await trigger.tap();
		await expect(first).toBeInViewport();
		const optionId = (await first.getAttribute('id'))!;
		await expect(search).toHaveAttribute('aria-activedescendant', optionId);
		await expect(search).toBeFocused();
		const bounds = (await list.boundingBox())!;
		expect(bounds.x).toBeGreaterThanOrEqual(0);
		expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);

		const session = await page.context().newCDPSession(page);
		const x = bounds.x + bounds.width / 2;
		const y = bounds.y + bounds.height - 16;
		await session.send('Input.dispatchTouchEvent', {
			type: 'touchStart',
			touchPoints: [{ x, y }]
		});
		for (const offset of [24, 48, 72, 96]) {
			await session.send('Input.dispatchTouchEvent', {
				type: 'touchMove',
				touchPoints: [{ x, y: y - offset }]
			});
		}
		await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
		await session.detach();

		await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
		await expect(first).toHaveCount(1);
		await expect(search).toHaveAttribute('aria-activedescendant', optionId);
		await expect(search).toBeFocused();
		await search.press('ArrowDown');
		await expect(list.getByRole('option', { name: 'Atlas Mobile' })).toBeInViewport();
	});
});

test('Select expires cached searches and discards requests from the previous directory', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/examples?example=AsyncSelect');
	const now = new Date('2026-01-01T00:00:00Z');
	await page.clock.install({ time: now });
	await page.clock.pauseAt(new Date(now.getTime() + 1000));

	const trigger = page.getByRole('button', { name: 'Projects Choose projects' });
	const search = page.getByRole('combobox', { name: 'Search Projects' });
	const list = page.getByRole('listbox', { name: 'Options' });
	const web = list.getByRole('option', { name: 'Atlas Web' });
	const desktop = list.getByRole('option', { name: 'Atlas Desktop' });
	await trigger.press('Enter');
	await search.fill('atlas');
	await page.clock.runFor(250);
	await expect(web).toBeVisible();

	await page.clock.runFor(5000);
	await search.fill('zephyr');
	await search.fill('atlas');
	await expect(web).toBeVisible();

	await page.clock.runFor(5001);
	await search.fill('zephyr');
	await search.fill('atlas');
	await expect(list).toHaveAttribute('aria-busy', 'true');
	await expect(web).toHaveCount(0);
	await page.clock.runFor(250);
	await expect(web).toBeVisible();

	await search.fill('a');
	await page.clock.runFor(100);
	// Change the data source while the search field retains focus.
	await page.getByRole('button', { name: 'Refresh directory' }).dispatchEvent('click');
	await page.clock.runFor(700);
	await expect(list).toHaveAttribute('aria-busy', 'true');
	await expect(web).toHaveCount(0);
	await page.clock.runFor(100);
	await expect(desktop).toBeVisible();
	await expect(search).toBeFocused();

	await search.fill('atlas');
	await expect(list).toHaveAttribute('aria-busy', 'true');
	await page.clock.runFor(250);
	await expect(desktop).toBeVisible();
});

test('creatable Select submits repeated values and resets with an external form', async ({
	page
}) => {
	await visit(page, '/examples?example=AsyncSelect');
	const trigger = page.getByRole('button', { name: /^Projects / });
	const search = page.getByRole('combobox', { name: 'Search Projects' });
	const web = page.getByRole('option', { name: 'Atlas Web' });
	const mobile = page.getByRole('option', { name: 'Atlas Mobile' });
	await trigger.press('Enter');
	await search.fill('Atlas');
	await expect(page.getByRole('option', { name: 'Atlas Migration' })).toBeDisabled();
	await search.press('Enter');
	await expect(web).toHaveAttribute('aria-selected', 'true');
	await expect(mobile).toHaveAttribute('aria-selected', 'false');
	await search.press('ArrowDown');
	await search.press('Enter');
	await expect(mobile).toHaveAttribute('aria-selected', 'true');
	await expect(web).toHaveAttribute('aria-selected', 'true');

	await search.fill('  New project  ');
	const newOption = page.getByRole('option', { name: 'Create “New project”' });
	await expect(newOption).toBeVisible();
	await search.press('Enter');
	await expect(page.getByRole('button', { name: 'Remove New project' })).toBeVisible();
	await expect(search).toHaveValue('');
	await search.fill('New project');
	await expect(page.getByRole('option', { name: 'New project', exact: true })).toBeVisible();
	await expect(newOption).toHaveCount(0);
	await search.press('Escape');
	await page.getByRole('button', { name: 'Save projects' }).click();
	await expect(page.getByText('Saved projects: atlas, atlas, New project')).toBeVisible();
	await page.getByRole('button', { name: 'Reset projects' }).click();
	await expect(trigger).toHaveAccessibleName('Projects Choose projects');
	await expect(page.getByRole('button', { name: 'Remove New project' })).toHaveCount(0);
});

test('Combobox retains input focus and submits suggestions or free text natively', async ({
	page
}) => {
	await visit(page, '/examples?example=Combobox');
	const input = page.getByRole('combobox', { name: 'Destination' });
	const suggestions = page.getByRole('listbox', { name: 'Options' });
	const save = page.getByRole('button', { name: 'Save destination' });
	await expect(input).toHaveValue('Bratislava');
	await expect(input).toHaveAttribute('required', '');
	await input.fill('pr');
	const prague = suggestions.getByRole('option', { name: 'Prague' });
	await expect(prague).toBeVisible();
	await expect(input).toBeFocused();
	await expect(input).toHaveAttribute('aria-activedescendant', (await prague.getAttribute('id'))!);
	await input.press('Enter');
	await expect(input).toHaveValue('Prague');
	await expect(input).toBeFocused();
	await expect(input).toHaveAttribute('aria-expanded', 'false');
	await save.click();
	await expect(page.getByText('Saved destination: Prague')).toBeVisible();

	await input.fill('Custom destination');
	await expect(page.getByText('No matching options.')).toBeVisible();
	await input.press('Enter');
	await expect(page.getByText('Saved destination: Custom destination')).toBeVisible();
	await page.getByRole('button', { name: 'Reset destination' }).click();
	await expect(input).toHaveValue('Bratislava');
});

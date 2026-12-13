import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';
import { buildProfile, loadProfile } from './profile-browser.mjs';

const entry = fileURLToPath(new URL('../test/consumer/main.js', import.meta.url));
const bundle = await buildProfile(entry);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });

try {
	for (const spelling of ['current', 'legacy']) {
		const page = await browser.newPage({ reducedMotion: 'reduce' });
		page.setDefaultTimeout(5000);
		const errors = [];
		page.on('pageerror', (error) => errors.push(error));
		try {
			await page.addInitScript((name) => (window.name = name), spelling);
			await loadProfile(page, bundle);
			const button = (name) => page.getByRole('button', { name, exact: true });
			const bindings = page.getByTestId('bindings');
			const events = page.getByTestId('events');

			await expect(bindings).toHaveText('false,false,false,,');
			await expect(page.getByText('Tools icon', { exact: true })).toBeVisible();
			await expect(page.getByText('Title', { exact: true })).toBeVisible();
			await button('Browse').press('Enter');
			await button('Open item').press('Enter');
			await button('Expand details').press('Enter');
			await button('Toggle tools').press('Enter');
			await expect(bindings).toHaveText('true,true,true,,');
			await expect(button('Item is open')).toBeDisabled();
			await expect(button('Item is open').locator('.las-home')).toBeAttached();
			await expect(page.getByText('Title', { exact: true })).toHaveCount(0);
			await expect(page.getByRole('textbox', { name: 'Title' })).toBeVisible();
			await button('Details heading').press('Enter');
			await button('Reset bindings').press('Enter');
			await expect(bindings).toHaveText('false,false,false,,');
			await expect(button('Browse')).toHaveAttribute('aria-expanded', 'false');
			await expect(button('Toggle tools')).toHaveAttribute('aria-expanded', 'false');
			await expect(button('Item is closed')).toBeEnabled();
			const toggles = 'navigation true, item, expander true, island true, expander false';
			await expect(events).toHaveText(toggles);

			await button('Open custom menu').press('Enter');
			await button('Choose Alpine').press('Enter');
			await page.getByRole('button', { name: /^Select color/ }).press('Enter');
			await page.getByRole('menuitem', { name: 'Alpine' }).click();
			const suggest = page.getByRole('combobox', { name: 'Suggest color' });
			await suggest.fill('Al');
			await page.getByRole('option', { name: 'Alpine' }).click();
			await expect(bindings).toHaveText('false,false,false,alpine,Alpine');
			const selections = `${toggles}, menu action, menu alpine, select alpine, suggest alpine`;
			await expect(events).toHaveText(selections);

			await button('Request confirmation').click();
			await expect(page.getByRole('dialog', { name: 'Review choice' })).toBeVisible();
			await button('Approve choice').click();
			await expect(events).toHaveText(`${selections}, confirmed`);

			await button('Choose file').click();
			await expect(page.getByRole('dialog', { name: 'Review file' })).toBeVisible();
			await expect(page.getByText('File label', { exact: true })).toHaveCount(0);
			await expect(button('Attach file')).toBeDisabled();
			await button('Discard file').click();
			await expect(events).toHaveText(`${selections}, confirmed, canceled`);

			await button('Show progress').click();
			const progress = page.getByRole('dialog', { name: 'File progress' });
			await expect(progress.getByText('0% done')).toBeVisible();
			await button('Advance progress').click();
			await expect(progress.getByText('50% done')).toBeVisible();
			await button('Dismiss progress').click();
			await expect(progress).toBeHidden();

			await button('Show terminal').click();
			await expect(page.getByRole('dialog', { name: 'Terminal review' })).toBeVisible();
			await button('Leave terminal').click();
			await expect(events).toHaveText(`${selections}, confirmed, canceled, terminal closed`);

			// Preloaded options enable virtualization on the very first render.
			const launch = button('Choose target');
			await launch.press('Enter');
			const catalog = page.getByRole('dialog', { name: 'Choose a target' });
			const trigger = catalog.getByRole('button', { name: /^Options/ });
			await trigger.press('ArrowDown');
			const menu = catalog.getByRole('menu');
			await expect(menu).toBeFocused();
			await page.keyboard.press('End');
			const last = menu.getByRole('menuitem', { name: 'Target 250', exact: true });
			await expect(last).toBeInViewport();
			await expect(menu).toHaveAttribute('aria-activedescendant', await last.getAttribute('id'));
			await page.keyboard.press('Enter');
			await expect(trigger).toBeFocused();
			await button('Confirm').press('Enter');
			await expect(events).toContainText('Target 250');
			await expect(launch).toBeFocused();
			if (errors.length) throw new AggregateError(errors, `Consumer errors using ${spelling} APIs`);
			console.log(`Packaged Svelte consumer passed using ${spelling} APIs.`);
		} finally {
			await page.close();
		}
	}
} finally {
	await browser.close();
}

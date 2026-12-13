import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('menu supports arrow, Home, End and typeahead navigation', async ({ page }) => {
	await visit(page, '/forms');

	const trigger = page.getByRole('button', { name: /Actions/ });
	const duplicate = page.getByRole('menuitem', { name: 'Duplicate' });
	const archive = page.getByRole('menuitem', { name: 'Archive' });
	const remove = page.getByRole('menuitem', { name: 'Delete' });

	await trigger.press('ArrowUp');
	await expect(remove).toBeFocused();
	await page.keyboard.press('ArrowDown');
	await expect(duplicate).toBeFocused();
	await page.keyboard.press('End');
	await expect(remove).toBeFocused();
	await page.keyboard.press('Home');
	await expect(duplicate).toBeFocused();
	await page.keyboard.press('a');
	await expect(archive).toBeFocused();
	await page.keyboard.press('Enter');
	const result = page.getByTestId('menu-result');
	await expect(result).toHaveText('archive');
	await expect(result).toHaveAttribute('data-action-count', '1');
	await expect(trigger).toBeFocused();
	await expect(trigger).toHaveAttribute('aria-expanded', 'false');
	await trigger.click();
	await duplicate.click();
	await expect(result).toHaveText('dup');
	await expect(result).toHaveAttribute('data-action-count', '2');
});

test('searchable select filters options and skips disabled results', async ({ page }) => {
	await visit(page, '/forms');

	const trigger = page.getByRole('button', { name: /^Country/ });
	const search = page.getByRole('combobox', { name: 'Search Country' });
	const options = page.getByRole('listbox').getByRole('option');
	const japan = page.getByRole('option', { name: 'Japan' });
	const activeOption = page.locator('[role="option"].active');

	await trigger.press('ArrowDown');
	await expect(search).toBeFocused();
	await expect(activeOption).toHaveText('Austria');
	await search.press('ArrowDown');
	await expect(activeOption).toHaveText('Canada');
	await search.press('ArrowDown');
	await expect(activeOption).toHaveText('Japan');
	await expect(search).toHaveAttribute('aria-activedescendant', (await japan.getAttribute('id'))!);

	await search.fill('fr');
	await expect(options).toHaveCount(1);
	await expect(options.first()).toBeDisabled();
	await search.press('Enter');
	await expect(search).toBeFocused();

	await search.fill('zzzz');
	await expect(options).toHaveCount(0);
	await expect(page.getByRole('status')).toHaveText('No matching options.');

	await search.fill('jAp');
	await expect(options).toHaveCount(1);
	await search.press('Enter');
	await expect(trigger).toHaveAccessibleName('Country Japan');
	await expect(trigger).toBeFocused();

	await trigger.press('Enter');
	await expect(search).toHaveValue('');
	await expect(options).toHaveCount(5);
	await expect(japan).toHaveAttribute('aria-selected', 'true');
	await search.press('Escape');
	await expect(search).toBeHidden();
	await expect(trigger).toBeFocused();
});

test('tab navigation leaves a portalled popup in document order with reduced motion', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/forms');

	const fruit = page.getByRole('button', { name: /^Fruit/ });
	const country = page.getByRole('button', { name: /^Country/ });
	const search = page.getByRole('combobox', { name: 'Search Country' });

	await fruit.press('Enter');
	await expect(page.getByRole('menuitem', { name: 'Apple' })).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(country).toBeFocused();
	await expect(page.getByRole('menu')).toBeHidden();

	await country.press('Enter');
	await expect(search).toBeFocused();
	expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
	await search.press('Shift+Tab');
	await expect(fruit).toBeFocused();
	await expect(search).toBeHidden();
});

test('select updates and restores focus while its popup fades out', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await visit(page, '/forms');

	await page.locator('html').evaluate((root) => {
		root.style.setProperty('--menu-animation-duration', '400ms');
	});

	const trigger = page.getByRole('button', { name: /^Fruit/ });
	const banana = page.getByRole('menuitem', { name: 'Banana' });
	const popup = page.locator('.menu-popover');
	await trigger.press('Enter');
	await expect(popup).toHaveCSS('opacity', '1');

	const closing = await banana.evaluate(async (item: HTMLButtonElement) => {
		const panel = item.closest<HTMLElement>('.menu-popover')!;
		item.click();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
		return {
			inert: panel.inert,
			fading: panel
				.getAnimations()
				.some(
					(animation) =>
						'transitionProperty' in animation && animation.transitionProperty === 'opacity'
				),
			current: item.getAttribute('aria-current')
		};
	});
	expect(closing).toEqual({ inert: true, fading: true, current: 'true' });
	await expect(trigger).toHaveAccessibleName('Fruit Banana');
	await expect(trigger).toBeFocused();
	await expect(popup).toHaveCount(0);

	await trigger.press('Enter');
	await expect(banana).toBeFocused();
	await expect
		.poll(() => banana.evaluate((el) => getComputedStyle(el, '::after').opacity))
		.toBe('1');
});

test.describe('dropdown on a touch screen', () => {
	test.use({ hasTouch: true, viewport: { width: 390, height: 664 } });

	test('fits above a low trigger and gives options a touch-sized target', async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'no-preference' });
		await visit(page, '/forms');

		const trigger = page.getByRole('button', { name: /Actions/ });
		await trigger.locator('..').evaluate((container: HTMLElement) => {
			Object.assign(container.style, {
				position: 'fixed',
				inset: 'auto 24px 12px auto',
				width: 'auto'
			});
		});

		await trigger.tap();
		const popup = page.locator('.menu-popover');
		await expect(popup).toHaveClass(/\babove\b/);
		await expect(popup).toHaveCSS('opacity', '1');
		const duplicate = page.getByRole('menuitem', { name: 'Duplicate' });
		expect((await duplicate.boundingBox())!.height).toBeGreaterThanOrEqual(44);
		expect((await popup.boundingBox())!.y).toBeLessThan((await trigger.boundingBox())!.y);
		await duplicate.tap();
		await expect(page.getByTestId('menu-result')).toHaveText('dup');
	});
});

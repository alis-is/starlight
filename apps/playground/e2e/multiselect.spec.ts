import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('searchable multiselect groups results and keeps the popup open when toggled', async ({
	page
}) => {
	await visit(page, '/forms#selection');
	const trigger = page.getByRole('button', { name: /^Tools / });
	const search = page.getByRole('combobox', { name: 'Search Tools' });
	const options = page.getByRole('listbox', { name: 'Options' });
	const design = options.getByRole('group', { name: 'Design' });
	const engineering = options.getByRole('group', { name: 'Engineering' });
	const figma = design.getByRole('option', { name: 'Figma' });
	const penpot = design.getByRole('option', { name: 'Penpot' });
	const github = engineering.getByRole('option', { name: 'GitHub' });
	const removeFigma = page.getByRole('button', { name: 'Remove Figma' });
	const removePenpot = page.getByRole('button', { name: 'Remove Penpot' });

	await expect(trigger).toHaveAccessibleName('Tools 1 selected');
	await trigger.press('ArrowDown');
	await expect(search).toBeFocused();
	await expect(options).toHaveAttribute('aria-multiselectable', 'true');
	await expect(design.getByRole('option')).toHaveText(['Figma', 'Penpot']);
	await expect(engineering.getByRole('option')).toHaveText(['GitHub', 'Linear']);
	await expect(engineering.getByRole('option', { name: 'Linear' })).toBeDisabled();
	await expect(options.getByRole('option', { name: 'Slack' })).toBeVisible();
	await expect(figma).toHaveAttribute('aria-selected', 'true');

	await search.press('ArrowDown');
	await expect(search).toHaveAttribute('aria-activedescendant', (await penpot.getAttribute('id'))!);
	await search.press('Enter');
	await expect(penpot).toHaveAttribute('aria-selected', 'true');
	await expect(search).toBeFocused();
	await expect(trigger).toHaveAccessibleName('Tools 2 selected');

	await github.click();
	await expect(github).toHaveAttribute('aria-selected', 'true');
	await expect(search).toBeFocused();
	await expect(search).toHaveAttribute('aria-activedescendant', (await github.getAttribute('id'))!);
	await expect(trigger).toHaveAccessibleName('Tools 3 selected');

	await search.fill('hub');
	await expect(design).toHaveCount(0);
	await expect(options.getByRole('option')).toHaveCount(1);
	await expect(search).toHaveAttribute('aria-activedescendant', (await github.getAttribute('id'))!);
	await search.press('Enter');
	await expect(github).toHaveAttribute('aria-selected', 'false');

	await search.press('Tab');
	await expect(removeFigma).toBeFocused();
	await expect(removeFigma).toHaveCSS('outline-style', 'solid');
	await expect(trigger).toHaveAttribute('aria-expanded', 'false');
	await removeFigma.press('Backspace');
	await expect(removeFigma).toHaveCount(0);
	await expect(removePenpot).toBeFocused();
	await removePenpot.press('Enter');
	await expect(trigger).toHaveAccessibleName('Tools Choose tools');
	await expect(trigger).toBeFocused();
	await expect(trigger).toHaveCSS('outline-style', 'none');
	await expect(page.locator('.sl-control').filter({ has: trigger })).not.toHaveCSS(
		'box-shadow',
		'none'
	);
});

test('multiselect without search supports focused options and reduced motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/forms#selection');
	// The static page is visible before keyboard handlers are attached.
	await expect(page.getByRole('link', { name: 'Forms', exact: true })).toHaveAttribute(
		'aria-current',
		'page'
	);
	const trigger = page.getByRole('button', { name: /^Topics / });
	const accessibility = page.getByRole('option', { name: 'Accessibility' });
	const testing = page.getByRole('option', { name: 'Testing' });
	const documentation = page.getByRole('option', { name: 'Documentation' });
	const popup = page.locator('.menu-popover');

	await trigger.press('ArrowDown');
	await expect(accessibility).toBeFocused();
	await accessibility.press('Space');
	await expect(accessibility).toHaveAttribute('aria-selected', 'true');
	await accessibility.press('ArrowDown');
	await expect(testing).toBeFocused();
	await testing.press('Enter');
	await expect(testing).toHaveAttribute('aria-selected', 'true');
	await testing.press('End');
	await expect(documentation).toBeFocused();
	await documentation.press('Home');
	await expect(accessibility).toBeFocused();
	await accessibility.press('Space');
	await expect(accessibility).toHaveAttribute('aria-selected', 'false');
	await expect(trigger).toHaveAccessibleName('Topics 1 selected');
	expect(await popup.evaluate((element) => element.getAnimations().length)).toBe(0);
	await accessibility.press('Escape');
	await expect(popup).toHaveCount(0);
	await expect(trigger).toBeFocused();
});

test.describe('multiselect on a touch screen', () => {
	test.use({ hasTouch: true, viewport: { width: 390, height: 664 } });

	test('toggles an option and provides a touch-sized remove button', async ({ page }) => {
		await visit(page, '/forms#selection');
		const trigger = page.getByRole('button', { name: /^Topics / });
		const accessibility = page.getByRole('option', { name: 'Accessibility' });
		const remove = page.getByRole('button', { name: 'Remove Accessibility' });
		await trigger.tap();
		await accessibility.tap();
		await expect(accessibility).toHaveAttribute('aria-selected', 'true');
		await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		const bounds = await remove.evaluate((button) => {
			const style = getComputedStyle(button);
			return { width: parseFloat(style.width), height: parseFloat(style.height) };
		});
		expect(bounds.width).toBeGreaterThanOrEqual(44);
		expect(bounds.height).toBeGreaterThanOrEqual(44);
		await remove.tap();
		await expect(remove).toHaveCount(0);
		await expect(trigger).toHaveAccessibleName('Topics Choose topics');
	});
});

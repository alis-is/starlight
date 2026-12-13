import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('tree navigation follows visible branches and keeps focus and selection independent', async ({
	page
}) => {
	await visit(page, '/examples?example=TreeView&preview=1');
	const tree = page.getByRole('tree', { name: 'Project files' });
	const guides = tree.getByRole('treeitem', { name: 'Guides' });
	const setup = tree.getByRole('treeitem', { name: 'Getting started' });
	const reference = tree.getByRole('treeitem', { name: 'Reference' });
	const themes = tree.getByRole('treeitem', { name: 'Themes' });
	const tokens = tree.getByRole('treeitem', { name: 'Tokens' });
	const archive = tree.getByRole('treeitem', { name: 'Archive' });
	const preview = page.getByTestId('preview');

	await expect(guides).toHaveAttribute('tabindex', '0');
	await guides.press('ArrowRight');
	await expect(setup).toBeFocused();
	await setup.press('ArrowDown');
	await expect(reference).toBeFocused();
	await reference.press('ArrowRight');
	await expect(reference).toHaveAttribute('aria-expanded', 'true');
	await expect(reference).toBeFocused();
	await reference.press('ArrowRight');
	await expect(themes).toBeFocused();
	await themes.press('ArrowDown');
	await expect(tokens).toBeFocused();
	await tokens.press('Space');
	await expect(tokens).toHaveAttribute('aria-selected', 'true');
	await expect(tree.getByRole('treeitem', { selected: true })).toHaveCount(1);
	await tokens.press('Enter');
	await expect(preview.getByRole('status')).toHaveText('Opened Tokens');

	await tokens.press('End');
	await expect(archive).toBeFocused();
	await expect(archive).toBeDisabled();
	await archive.press('Enter');
	await expect(tokens).toHaveAttribute('aria-selected', 'true');
	await archive.press('r');
	await expect(reference).toBeFocused();
	await reference.press('ArrowLeft');
	await expect(reference).toHaveAttribute('aria-expanded', 'false');
	await expect(tokens).toHaveCount(0);
	await reference.press('ArrowLeft');
	await expect(guides).toBeFocused();
});

test('tree restores focus after an external collapse and mirrors branch arrows in RTL', async ({
	page
}) => {
	await visit(page, '/examples?example=TreeView&preview=1');
	const tree = page.getByRole('tree', { name: 'Project files' });
	const guides = tree.getByRole('treeitem', { name: 'Guides' });
	const setup = tree.getByRole('treeitem', { name: 'Getting started' });
	const assets = tree.getByRole('treeitem', { name: 'Assets' });
	await tree.evaluate((element) => element.setAttribute('dir', 'rtl'));
	await guides.press('ArrowLeft');
	await expect(setup).toBeFocused();
	await page
		.getByRole('button', { name: 'Collapse all' })
		.evaluate((button) => (button as HTMLButtonElement).click());
	await expect(setup).toHaveCount(0);
	await expect(guides).toBeFocused();
	await guides.press('ArrowLeft');
	await expect(guides).toHaveAttribute('aria-expanded', 'true');
	await assets.locator('.disclosure').click();
	await expect(assets).toHaveAttribute('aria-expanded', 'true');
	await expect(assets).toHaveAttribute('aria-selected', 'false');
});

test('the palette filters commands and restores focus after keyboard and pointer actions', async ({
	page
}) => {
	await page.setViewportSize({ width: 360, height: 740 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/examples?example=CommandPalette&preview=1');
	const trigger = page.getByRole('button', { name: 'Open commands' });
	const palette = page.getByRole('dialog', { name: 'Workspace commands' });
	const search = palette.getByRole('combobox', { name: 'Search commands' });
	const notes = palette.getByRole('option', { name: 'Open café notes' });
	const feedback = page.getByTestId('preview').getByRole('status');

	await trigger.click();
	await expect(palette).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
	await expect(search).toBeFocused();
	await expect(palette.getByRole('option', { name: 'Invite a teammate' })).toBeDisabled();
	await search.press('ArrowDown');
	await expect(notes).toHaveAttribute('aria-selected', 'true');
	await expect(search).toHaveAttribute('aria-activedescendant', (await notes.getAttribute('id'))!);
	await search.fill('nowhere');
	await expect(palette.getByRole('status')).toHaveText('No commands found');
	await expect(search).toHaveAttribute('aria-expanded', 'false');
	await search.press('Enter');
	await expect(palette).toBeVisible();
	await search.fill('cafe minutes');
	await expect(palette.getByRole('option')).toHaveCount(1);
	await search.press('Enter');
	await expect(palette).toBeHidden();
	await expect(trigger).toBeFocused();
	await expect(feedback).toHaveText('Open café notes selected');

	await trigger.press('Control+Shift+p');
	await expect(search).toHaveValue('');
	await expect(search).toBeFocused();
	await search.press('Escape');
	await expect(trigger).toBeFocused();
	await expect(palette).toBeHidden();
	await trigger.click();
	await palette.getByRole('option', { name: 'Create draft' }).click();
	await expect(feedback).toHaveText('Create draft selected');
	await expect(trigger).toBeFocused();
	await trigger.press('F2');
	await expect(feedback).toHaveText('Open café notes selected');
	await expect(palette).toBeHidden();
});

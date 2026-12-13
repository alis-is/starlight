import { visit } from './visit';
import { expect, test } from '@playwright/test';

const longLabel = 'InternationalizationAndAccessibilityResearchArchiveForCrossFunctionalTeams';

test('Select submits successful controls and resets the initial selection', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/forms#selection');
	const form = page.getByRole('form', { name: 'Selection form' });
	const tools = page.getByRole('button', { name: /^Tools / });
	const format = page.getByRole('button', { name: /^Format / });
	const topics = page.getByRole('button', { name: /^Topics / });
	const fruit = page.getByRole('button', { name: /^Fruit / });
	const submit = page.getByRole('button', { name: 'Submit selection' });
	const reset = page.getByRole('button', { name: 'Reset selection' });
	const submitted = page.getByTestId('selection-data');

	await expect(format).toHaveAccessibleName('Format Markdown');
	// Associate the existing unnamed Select with the same form to test its reset behavior.
	await fruit.evaluate((button) => button.setAttribute('form', 'selection-form'));
	await expect(form.getByRole('button', { name: 'Workspace Design team' })).toBeDisabled();
	await submit.click();
	await expect(submitted).toHaveText('tool=figma&format=markdown');

	await tools.press('ArrowDown');
	const search = page.getByRole('combobox', { name: 'Search Tools' });
	await search.fill('Penpot');
	await search.press('Enter');
	await search.press('Escape');
	await format.press('Enter');
	await page.getByRole('menuitem', { name: 'Plain text' }).press('Enter');
	await topics.press('ArrowDown');
	await page.getByRole('option', { name: 'Accessibility' }).press('Space');
	await page.keyboard.press('Escape');
	await fruit.press('Enter');
	await page.getByRole('menuitem', { name: 'Banana' }).press('Enter');
	await submit.click();
	await expect(submitted).toHaveText('tool=figma&tool=penpot&format=text&topic=accessibility');

	await form.evaluate((element) => {
		element.addEventListener('reset', (event) => event.preventDefault(), { once: true });
	});
	await reset.click();
	await expect(tools).toHaveAccessibleName('Tools 2 selected');
	await expect(topics).toHaveAccessibleName('Topics 1 selected');
	await expect(format).toHaveAccessibleName('Format Plain text');

	await reset.click();
	await expect(tools).toHaveAccessibleName('Tools 1 selected');
	await expect(topics).toHaveAccessibleName('Topics Choose topics');
	await expect(format).toHaveAccessibleName('Format Markdown');
	await expect(fruit).toHaveAccessibleName('Fruit Choose a fruit');
	await expect(page.getByTestId('fruit-value')).toHaveText('—');
	await expect(page.getByRole('button', { name: 'Remove Figma' })).toBeVisible();
	await submit.click();
	await expect(submitted).toHaveText('tool=figma&format=markdown');
});

test('filtering and chips animate while repeated options keep distinct keyboard targets', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.setViewportSize({ width: 390, height: 680 });
	await visit(page, '/forms#selection');
	await expect(page.getByRole('button', { name: 'Format Markdown' })).toBeVisible();
	await page.locator('html').evaluate((element) => {
		element.style.setProperty('--sl-duration', '1200ms');
		element.style.setProperty('--menu-animation-duration', '0ms');
	});

	const tools = page.getByRole('button', { name: /^Tools / });
	const search = page.getByRole('combobox', { name: 'Search Tools' });
	const results = page.getByRole('listbox', { name: 'Options' });
	const shortOption = results.getByRole('option', { name: 'Research archive', exact: true });
	const longOption = results.getByRole('option', { name: longLabel, exact: true });
	const chip = page.locator('.selection-chip').filter({ hasText: longLabel });
	const remove = page.getByRole('button', { name: `Remove ${longLabel}` });

	await tools.press('ArrowDown');
	await search.fill('archive');
	await expect(results.getByRole('option')).toHaveCount(2);
	await expect.poll(() => results.evaluate((list) => list.getAnimations().length)).toBe(1);
	await expect(search).toHaveAttribute(
		'aria-activedescendant',
		(await shortOption.getAttribute('id'))!
	);
	// Non-virtual rows can grow to show long words, even at narrow widths.
	const label = longOption.locator('.item-label');
	expect(await label.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
	expect((await longOption.boundingBox())!.height).toBeGreaterThan(
		(await shortOption.boundingBox())!.height
	);

	await search.press('ArrowDown');
	await expect(search).toHaveAttribute(
		'aria-activedescendant',
		(await longOption.getAttribute('id'))!
	);
	await search.press('Enter');
	await expect(longOption).toHaveAttribute('aria-selected', 'true');
	await expect(search).toBeFocused();
	// WebKit exposes a zero-duration setup animation before the actual intro.
	await expect
		.poll(() =>
			chip.evaluate((element) =>
				element.getAnimations().some((a) => Number(a.effect?.getTiming().duration) > 0)
			)
		)
		.toBe(true);
	expect(await chip.evaluate((element) => element.scrollWidth)).toBeLessThan(390);
	await expect(chip).toHaveCSS('opacity', '1');

	await search.press('Escape');
	// Inspect the exit before waiting for the accessibility tree to drop the button.
	await remove.press('Delete');
	await expect
		.poll(() =>
			chip.evaluate((element) =>
				element.getAnimations().some((animation) => animation.playState === 'running')
			)
		)
		.toBe(true);
	await expect(page.getByRole('button', { name: 'Remove Figma' })).toBeFocused();
	await expect(remove).toHaveCount(0);
	await expect(chip).toHaveCount(0);
});

test('reduced motion skips the filter and selection chip animations', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/forms#selection');
	await expect(page.getByRole('button', { name: 'Format Markdown' })).toBeVisible();
	const tools = page.getByRole('button', { name: /^Tools / });
	const search = page.getByRole('combobox', { name: 'Search Tools' });
	const chip = page.locator('.selection-chip').filter({ hasText: 'Penpot' });

	await tools.press('ArrowDown');
	await search.fill('Penpot');
	const penpot = page.getByRole('option', { name: 'Penpot' });
	await expect(penpot).toBeVisible();
	expect(
		await page.getByRole('listbox').evaluate((element) => element.getAnimations().length)
	).toBe(0);
	await search.press('Enter');
	await expect(chip).toBeVisible();
	expect(await chip.evaluate((element) => element.getAnimations().length)).toBe(0);
	await search.press('Escape');
	await page.getByRole('button', { name: 'Remove Penpot' }).press('Enter');
	await expect(chip).toHaveCount(0);
});

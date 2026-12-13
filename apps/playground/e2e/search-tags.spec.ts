import { visit } from './visit';
import { expect, test, type Locator } from '@playwright/test';

async function updateComposition(input: Locator, text: string) {
	await input.evaluate((field: HTMLInputElement, value) => {
		field.value = value;
		// The component tracks the composition even when the input event omits isComposing.
		field.dispatchEvent(new InputEvent('input', { bubbles: true }));
	}, text);
}

test('Combobox debounces searches, retries by keyboard, and shows rich recent suggestions', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/examples?example=Combobox');
	const input = page.getByRole('combobox', { name: 'Destination' });
	const list = page.getByRole('listbox', { name: 'Options' });
	const retry = page.getByRole('button', { name: 'Retry' });
	await expect(input).toHaveValue('Bratislava');
	const now = new Date('2026-01-01T00:00:00Z');
	await page.clock.install({ time: now });
	await page.clock.pauseAt(new Date(now.getTime() + 1000));
	await input.fill('os');
	await page.clock.runFor(275);
	await expect(list).toHaveAttribute('aria-busy', 'true');
	await page.clock.runFor(100);
	await expect(page.getByText('Could not load options.')).toBeVisible();
	await input.press('Tab');
	await expect(retry).toBeFocused();
	await retry.press('Shift+Tab');
	await expect(input).toBeFocused();
	await input.press('Tab');
	await retry.press('Enter');
	await expect(input).toBeFocused();
	await page.clock.runFor(375);
	const oslo = list.getByRole('option', { name: 'Oslo Norway' });
	await expect(oslo).toBeVisible();
	await input.press('Enter');
	await expect(input).toHaveValue('Oslo');
	await page.clock.resume();
	await page.getByRole('button', { name: 'Show suggestions' }).click();
	await expect(input).toBeFocused();
	const recent = list.getByRole('group', { name: 'Recent searches' });
	await expect(recent.getByRole('option', { name: 'Oslo Norway' })).toBeVisible();
	await expect(list).not.toHaveAttribute('aria-busy', 'true');
	await expect(list.getByRole('option', { name: 'Oslo Norway' })).toHaveCount(1);
});

test('Select reuses successful results and exposes retry from the search input', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/examples?example=AsyncSelect');
	const trigger = page.getByRole('button', { name: 'Projects Choose projects' });
	const input = page.getByRole('combobox', { name: 'Search Projects' });
	const web = page.getByRole('option', { name: 'Atlas Web' });
	await trigger.click();
	await input.fill('atlas');
	await expect(web).toBeVisible();
	await input.fill('offline');
	await expect(page.getByText('Could not load options.')).toBeVisible();
	await input.press('Tab');
	const retry = page.getByRole('button', { name: 'Retry' });
	await expect(retry).toBeFocused();
	await retry.press('Enter');
	await expect(input).toBeFocused();
	await expect(page.getByRole('option', { name: 'Create “offline”' })).toBeVisible();

	const now = new Date('2026-01-01T00:00:00Z');
	await page.clock.install({ time: now });
	await page.clock.pauseAt(new Date(now.getTime() + 1000));
	await input.fill('atlas');
	await expect(web).toBeVisible();
	await page.clock.resume();
});

test('search fields wait for committed composition text and leave composition keys alone', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/examples?example=Combobox');
	const destination = page.getByRole('combobox', { name: 'Destination' });
	await destination.focus();
	await destination.dispatchEvent('compositionstart');
	await updateComposition(destination, 'pr');
	await destination.dispatchEvent('keydown', { key: 'ArrowDown' });
	await expect(destination).toHaveAttribute('aria-expanded', 'false');
	await destination.dispatchEvent('compositionend', { data: 'pr' });
	const prague = page.getByRole('option', { name: 'Prague Czechia' });
	await expect(prague).toBeVisible();
	await destination.evaluate((input) => {
		const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true });
		Object.defineProperty(enter, 'keyCode', { value: 229 });
		input.dispatchEvent(enter);
	});
	await expect(destination).toHaveValue('pr');
	await expect(prague).toBeVisible();
	await destination.press('Enter');
	await expect(destination).toHaveValue('Prague');

	await visit(page, '/examples?example=AsyncSelect');
	await page.getByRole('button', { name: 'Projects Choose projects' }).click();
	const search = page.getByRole('combobox', { name: 'Search Projects' });
	const atlas = page.getByRole('option', { name: 'Atlas Web' });
	await search.fill('atlas');
	await expect(atlas).toBeVisible();
	await search.dispatchEvent('compositionstart');
	await updateComposition(search, 'zephyr');
	await search.dispatchEvent('keydown', { key: 'Enter' });
	await search.dispatchEvent('keydown', { key: 'Escape' });
	await expect(search).toBeFocused();
	await expect(atlas).toHaveAttribute('aria-selected', 'false');
	await search.dispatchEvent('compositionend', { data: 'zephyr' });
	await expect(page.getByRole('option', { name: 'Zephyr Research' })).toBeVisible();
	await expect(atlas).toHaveCount(0);
});

test('TagInput creates, edits and removes tags in RTL and uses the associated form', async ({
	page
}) => {
	await visit(page, '/examples?example=TagInput');
	const input = page.getByRole('textbox', { name: 'Topics' });
	await input.evaluate((element) => element.closest('.sl-control')?.setAttribute('dir', 'rtl'));
	await input.fill('API, RTL,');
	await expect(input).toHaveValue('');
	await expect(page.getByRole('button', { name: 'Edit API' })).toBeVisible();
	const rtl = page.getByRole('button', { name: 'Edit RTL' });
	await input.press('ArrowRight');
	await expect(rtl).toBeFocused();
	await rtl.press('Enter');
	const editor = page.getByRole('textbox', { name: 'Edit RTL' });
	await expect(editor).toBeFocused();
	await editor.fill('Internationalization');
	await editor.press('Enter');
	const edited = page.getByRole('button', { name: 'Edit Internationalization' });
	await expect(edited).toBeFocused();
	await edited.press('ArrowRight');
	const api = page.getByRole('button', { name: 'Edit API' });
	await expect(api).toBeFocused();
	await api.press('Delete');
	await expect(api).toHaveCount(0);
	await expect(edited).toBeFocused();
	await page.getByRole('button', { name: 'Save topics' }).click();
	await expect(
		page.getByText('Saved topics: Accessibility, Design systems, Internationalization')
	).toBeVisible();
	await page.getByRole('button', { name: 'Reset topics' }).click();
	await expect(edited).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Edit Accessibility' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Edit Design systems' })).toBeVisible();
});

test('TagInput splits and edits tags after composition settles', async ({ page }) => {
	await visit(page, '/examples?example=TagInput');
	const draft = page.getByRole('textbox', { name: 'Topics' });
	const tokyo = page.getByRole('button', { name: 'Edit 東京' });
	await draft.focus();
	await draft.dispatchEvent('compositionstart');
	await updateComposition(draft, '東京,京都');
	await draft.dispatchEvent('keydown', { key: 'Enter' });
	await expect(draft).toHaveValue('東京,京都');
	await expect(tokyo).toHaveCount(0);
	await draft.dispatchEvent('compositionend', { data: '東京,京都' });
	await expect(tokyo).toBeVisible();
	await expect(draft).toHaveValue('京都');

	await draft.press('Enter');
	const kyoto = page.getByRole('button', { name: 'Edit 京都' });
	await kyoto.click();
	const editor = page.getByRole('textbox', { name: 'Edit 京都' });
	await expect(editor).toBeFocused();
	await editor.dispatchEvent('compositionstart');
	await updateComposition(editor, '大阪');
	await editor.dispatchEvent('keydown', { key: 'Enter' });
	await editor.dispatchEvent('keydown', { key: 'Escape' });
	await expect(editor).toBeFocused();
	await editor.dispatchEvent('compositionend', { data: '大阪' });
	await editor.press('Enter');
	await expect(page.getByRole('button', { name: 'Edit 大阪' })).toBeFocused();
});

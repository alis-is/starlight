import { hydrated, visit } from './visit';
import { expect, test } from '@playwright/test';

test('password visibility is accessible and can be disabled', async ({ page }) => {
	await visit(page, '/forms');

	const password = page.getByLabel('Password', { exact: true });
	await expect(password).toHaveAttribute('autocomplete', 'new-password');
	await password.fill('demo password');
	const show = page.getByRole('button', { name: 'Show password' });
	await expect(show).toHaveAttribute('aria-controls', (await password.getAttribute('id'))!);
	await show.click();
	await expect(password).toBeFocused();
	await expect(password).toHaveAttribute('type', 'text');
	await page.getByRole('button', { name: 'Hide password' }).press('Space');
	await expect(password).toHaveAttribute('type', 'password');
	await expect(password).toHaveValue('demo password');

	const confirmation = page.getByLabel('Confirm password', { exact: true });
	await expect(confirmation).toHaveAttribute('type', 'password');
	await expect(
		page.locator('.sl-field').filter({ has: confirmation }).getByRole('button')
	).toHaveCount(0);
});

test('character counts follow native limits, descriptions, and clearing', async ({ page }) => {
	await visit(page, '/forms');

	const name = page.getByLabel('Name', { exact: true });
	await expect(name).toHaveAccessibleDescription('Shown on your profile 0 of 40 characters');
	await name.fill('A😀');
	await expect(name).toHaveAccessibleDescription('Shown on your profile 3 of 40 characters');
	await name.fill('x'.repeat(41));
	await expect(name).toHaveValue('x'.repeat(40));
	await expect(page.getByText('40 of 40 characters', { exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'Clear input' }).press('Enter');
	await expect(name).toHaveAccessibleDescription('Shown on your profile 0 of 40 characters');

	const bio = page.getByRole('textbox', { name: 'Bio' });
	await bio.fill('First\nSecond');
	await expect(bio).toHaveAttribute('maxlength', '240');
	await expect(bio).toHaveAccessibleDescription('12 of 240 characters');
});

test('input affixes stay beside the value and do not count toward the native limit', async ({
	page
}) => {
	await visit(page, '/forms');

	const budget = page.getByRole('spinbutton', { name: 'Budget' });
	await budget.fill('125.5');
	await expect(budget).toHaveValue('125.5');
	await expect(budget).toHaveAccessibleDescription('$ USD');
	await expect(page.getByText('USD', { exact: true })).toBeVisible();

	const handle = page.getByRole('textbox', { name: 'Profile handle' });
	await handle.fill('x'.repeat(25));
	await expect(handle).toHaveValue('x'.repeat(24));
	await expect(handle).toHaveAccessibleDescription('@ 24 of 24 characters');
});

test('password feedback updates while typing and remains visible when revealed', async ({
	page
}) => {
	await visit(page, '/forms');

	const password = page.getByLabel('Password', { exact: true });
	await expect(password).toHaveAccessibleDescription('');
	await password.fill('abc');
	await expect(page.getByText('Length and variety: Very low')).toBeVisible();
	await expect(password).toHaveAccessibleDescription('Length and variety: Very low');

	await password.fill('Cozy Lamp Blue Trail 89');
	await expect(page.getByText('Length and variety: High')).toBeVisible();
	await page.getByRole('button', { name: 'Show password' }).click();
	await expect(password).toHaveAccessibleDescription('Length and variety: High');

	await password.clear();
	await expect(page.getByText('Length and variety: High')).toHaveCount(0);
	await expect(password).toHaveAccessibleDescription('');

	const confirmation = page.getByLabel('Confirm password', { exact: true });
	await confirmation.fill('abc');
	await expect(confirmation).toHaveAccessibleDescription('');
});

test('password autofill updates strength and survives visibility changes with the selection intact', async ({
	page
}) => {
	await visit(page, '/forms');
	const password = page.getByLabel('Password', { exact: true });
	await password.evaluate((input: HTMLInputElement) => {
		input.value = 'Cozy Lamp Blue Trail 89';
		input.dispatchEvent(new AnimationEvent('animationstart', { animationName: 'sl-autofill' }));
	});
	await expect(password).toHaveAccessibleDescription('Length and variety: High');

	await password.focus();
	await password.evaluate((input: HTMLInputElement) => input.setSelectionRange(2, 8, 'backward'));
	const original = await password.elementHandle();
	await page.getByRole('button', { name: 'Show password' }).click();
	await expect(password).toHaveAttribute('type', 'text');
	await expect(password).toBeFocused();
	await expect(password).toHaveValue('Cozy Lamp Blue Trail 89');
	await expect
		.poll(() =>
			password.evaluate(
				(input: HTMLInputElement, original) => [
					input === original,
					input.selectionStart,
					input.selectionEnd,
					input.selectionDirection
				],
				original
			)
		)
		.toEqual([true, 2, 8, 'backward']);

	await password.evaluate((input: HTMLInputElement) => (input.value = 'orbit'));
	await page.getByRole('button', { name: 'Hide password' }).click();
	await expect(password).toHaveAttribute('type', 'password');
	await expect(password).toHaveValue('orbit');
	await expect(password).toHaveAccessibleDescription('Length and variety: Very low');
});

test('text input and textarea keep native composition text and reflect replacements', async ({
	page
}) => {
	await visit(page, '/forms');
	for (const [label, expected] of [
		['Name', 'Shown on your profile 3 of 40 characters'],
		['Bio', '3 of 240 characters']
	]) {
		const field = page.getByRole('textbox', { name: label, exact: true });
		await field.focus();
		await field.evaluate((input: HTMLInputElement | HTMLTextAreaElement) => {
			input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
			input.value = 'せいざ';
			input.dispatchEvent(
				new InputEvent('input', {
					bubbles: true,
					inputType: 'insertCompositionText',
					isComposing: true
				})
			);
		});
		await expect(field).toHaveValue('せいざ');
		await field.evaluate((input: HTMLInputElement | HTMLTextAreaElement) => {
			input.value = '星座';
			input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
			input.dispatchEvent(new InputEvent('input', { bubbles: true }));
		});
		await expect(field).toHaveValue('星座');
		await field.evaluate((input: HTMLInputElement | HTMLTextAreaElement) => {
			input.value = '北の星';
			input.dispatchEvent(new Event('change', { bubbles: true }));
		});
		await expect(field).toHaveAccessibleDescription(expected);
	}
});

test('text controls preserve edits made before hydration and retain their reset defaults', async ({
	page
}) => {
	let resume!: () => void;
	const pause = new Promise<void>((resolve) => (resume = resolve));
	await page.route('**/_app/immutable/entry/start.*.js', async (route) => {
		await pause;
		await route.continue();
	});
	const demo = page.getByTestId('section-native');
	const target = demo.getByLabel('Observing target');
	const notes = demo.getByLabel('Observing notes');
	const exposure = demo.getByRole('spinbutton', { name: 'Exposure time' });
	const code = demo.getByRole('textbox', { name: 'Access code' });
	try {
		await page.goto('/advanced-forms', { waitUntil: 'commit' });
		await expect(target).toHaveValue('Vega');
		await expect(notes).toHaveValue('Look north');
		await expect(exposure).toHaveValue('12.5');
		await expect(code).toHaveValue('241680');
		await expect(page.locator('.app-layout[data-ready]')).toHaveCount(0);
		await target.evaluate((input: HTMLInputElement) => (input.value = 'Altair'));
		await notes.evaluate((input: HTMLTextAreaElement) => (input.value = 'Look west'));
		await exposure.evaluate((input: HTMLInputElement) => (input.value = '9.25'));
		await code.evaluate((input: HTMLInputElement) => (input.value = '０２ ４６８２'));
	} finally {
		resume();
	}

	await hydrated(page);
	await expect(target).toHaveValue('Altair');
	await expect(notes).toHaveValue('Look west');
	await expect(exposure).toHaveAttribute('aria-valuenow', '9.25');
	await expect(code).toHaveValue('024682');
	await expect(demo.locator('.pin-cells')).toHaveText('024682');
	await expect(demo.getByTestId('native-form-values')).toContainText('Altair, Look west');
	await demo.getByRole('button', { name: 'Submit formatted values' }).click();
	await expect(demo.getByLabel('Submitted formatted values')).toHaveText('9.25 · 024682');
	await demo.getByRole('button', { name: 'Reset preferences' }).click();
	await expect(target).toHaveValue('Orion');
	await expect(notes).toHaveValue('Clear skies');
	await demo.getByRole('button', { name: 'Reset formatted values' }).click();
	await expect(exposure).toHaveValue('8');
	await expect(code).toHaveValue('000000');
});

test('autosizing follows wrapping on resize and shrinks back to the requested rows', async ({
	page
}) => {
	await page.setViewportSize({ width: 1100, height: 820 });
	await visit(page, '/forms');
	const field = page.getByRole('textbox', { name: 'Bio' });
	await page.evaluate(() => document.fonts.ready);
	const height = () => field.evaluate((node) => node.clientHeight);
	const initial = await height();
	await field.fill('Following the winter constellations across the evening sky. '.repeat(4));
	const wide = await height();
	await page.setViewportSize({ width: 360, height: 720 });
	await expect.poll(height).toBeGreaterThan(wide);
	await expect
		.poll(() => field.evaluate((node) => node.scrollHeight - node.clientHeight))
		.toBeLessThanOrEqual(1);
	await page.setViewportSize({ width: 1100, height: 820 });
	await expect.poll(height).toBe(wide);
	await field.clear();
	await expect.poll(height).toBe(initial);
});

test('icons stay on the value row at narrow widths with enlarged labels and values', async ({
	page
}) => {
	await page.setViewportSize({ width: 320, height: 740 });
	await visit(page, '/forms');
	const controls = [
		page.locator('input[autocomplete="new-password"]').first(),
		page.locator('.sl-input').filter({ hasText: 'USD' }).getByRole('spinbutton')
	];
	for (const direction of ['ltr', 'rtl']) {
		for (const fontSize of [16, 32, 64]) {
			await page.evaluate(
				({ direction, fontSize }) => {
					document.documentElement.dir = direction;
					document.body.style.setProperty('--input-font-size', `${fontSize}px`);
					document.body.style.setProperty('--input-label-font-size', `${fontSize * 0.875}px`);
					document.body.style.setProperty('--input-line-height', '1.8');
				},
				{ direction, fontSize }
			);
			for (const control of controls) {
				const measurements = await control.evaluate((input) => {
					const field = input.closest('.sl-input')!;
					const label = field.querySelector('.sl-field-label')!;
					label.textContent = 'A longer label for this field which wraps above the value';
					const leading = field.querySelector('.sl-input-leading, .sl-input-affix')!;
					const center = (el: Element) => {
						const rect = el.getBoundingClientRect();
						return rect.top + rect.height / 2;
					};
					const start = getComputedStyle(field).direction === 'rtl' ? 'right' : 'left';
					const bounds = field.getBoundingClientRect();
					const overflow = Math.max(
						0,
						...[...field.querySelectorAll('input, button, .sl-input-affix, .sl-field-label')].map(
							(el) =>
								Math.max(
									el.getBoundingClientRect().right - bounds.right,
									bounds.left - el.getBoundingClientRect().left
								)
						)
					);
					const labelBounds = label.getBoundingClientRect();
					const inputBounds = input.getBoundingClientRect();
					return {
						inputWidth: inputBounds.width,
						labelOverlap: labelBounds.bottom - inputBounds.top,
						offsets: [
							overflow,
							labelBounds[start] - leading.getBoundingClientRect()[start],
							...[leading, ...field.querySelectorAll('button svg')].map(
								(icon) => center(input) - center(icon)
							)
						]
					};
				});
				expect(measurements.inputWidth).toBeGreaterThan(24);
				expect(measurements.labelOverlap).toBeLessThanOrEqual(1);
				for (const delta of measurements.offsets) expect(Math.abs(delta)).toBeLessThan(1.5);
			}
		}
	}
});

import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('validation animates while the accessible description follows the current value', async ({
	page
}) => {
	await visit(page, '/forms');
	const email = page.getByLabel('Email', { exact: true });
	await email.evaluate((input) =>
		input.closest<HTMLElement>('.sl-field')!.style.setProperty('--sl-duration', '1s')
	);

	await email.fill('invalid');
	await expect(email).toHaveAttribute('aria-invalid', 'true');
	await expect(email).toHaveAccessibleDescription('Invalid email');
	const error = page.getByText('Invalid email', { exact: true });
	await expect(page.getByText('Used for account updates', { exact: true })).toHaveCount(0);
	await expect
		.poll(() => error.evaluate((hint) => hint.parentElement!.getAnimations().length))
		.toBeGreaterThan(0);

	await email.fill('name@example.com');
	await expect(email).toHaveAttribute('aria-invalid', 'false');
	await expect(email).toHaveAccessibleDescription('Used for account updates');
	const success = page.getByRole('img', { name: 'Success' });
	await expect
		.poll(() => success.evaluate((mark) => mark.getAnimations({ subtree: true }).length))
		.toBeGreaterThan(0);
	await expect(error).toBeHidden();
});

test('clearing animates the action while updating the value and restoring focus', async ({
	page
}) => {
	await visit(page, '/forms');
	const name = page.getByLabel('Name', { exact: true });
	const field = page.locator('.sl-field').filter({ has: name });
	await field.evaluate((element) => element.style.setProperty('--sl-duration', '0s'));
	await name.fill('Alex');
	const clear = field.getByRole('button', { name: 'Clear input' });
	await expect(clear).toBeEnabled();
	await field.evaluate((element) => element.style.setProperty('--sl-duration', '1s'));

	await clear.press('Enter');
	await expect(name).toHaveValue('');
	await expect(name).toBeFocused();
	await expect(page.getByTestId('name-value')).toHaveText('—');
	await expect(clear).toHaveCount(0);
	await expect
		.poll(() =>
			field
				.locator('.sl-input-clear')
				.evaluate((button) =>
					button
						.getAnimations()
						.some(
							(motion) => motion instanceof CSSTransition && motion.transitionProperty === 'width'
						)
				)
		)
		.toBe(true);
});

test('validation reverses from the visible message size during rapid edits', async ({ page }) => {
	await visit(page, '/forms');
	const email = page.getByLabel('Email', { exact: true });
	await email.evaluate((input) => {
		const field = input.closest<HTMLElement>('.sl-field')!;
		field.style.setProperty('--sl-duration', '1s');
		field.style.setProperty('--input-hint-font-size', '1.25rem');
		field.style.width = '10rem';
	});

	await email.fill('invalid');
	await expect(email).toHaveAccessibleDescription('Invalid email');
	const status = page.locator('.sl-field').filter({ has: email }).locator('[aria-live="polite"]');
	await expect.poll(() => status.evaluate((node) => node.getAnimations().length)).toBe(1);

	for (const [value, valid, description] of [
		['name@example.com', true, 'Used for account updates'],
		['bad', false, 'Invalid email'],
		['', true, 'Used for account updates']
	] as const) {
		const { before, after, count } = await status.evaluate(async (node, value) => {
			const animation = node.getAnimations()[0];
			animation.pause();
			await animation.ready;
			animation.currentTime = 325;
			const style = getComputedStyle(node);
			const before = [parseFloat(style.blockSize), parseFloat(style.opacity)];

			const input = node.closest('.sl-field')!.querySelector('input')!;
			input.value = value;
			input.dispatchEvent(new Event('input', { bubbles: true }));
			await new Promise(requestAnimationFrame);

			const animations = node.getAnimations();
			const [replacement] = animations;
			replacement.pause();
			await replacement.ready;
			replacement.currentTime = 0;
			const start = getComputedStyle(node);
			const after = [parseFloat(start.blockSize), parseFloat(start.opacity)];
			replacement.play();
			return {
				before,
				after,
				count: animations.length
			};
		}, value);
		expect(count).toBe(1);
		// The engine rounds layout and keyframe sizes separately to fractional CSS pixels.
		expect(after[0]).toBeCloseTo(before[0], 1);
		expect(after[1]).toBeCloseTo(before[1]);
		await expect(email).toHaveAttribute('aria-invalid', String(!valid));
		await expect(email).toHaveAccessibleDescription(description);
	}

	await expect.poll(() => status.evaluate((node) => node.getAnimations().length)).toBe(0);
});

test('reduced motion skips animations on validation and clearing', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/forms');
	const section = page.getByTestId('section-inputs');
	await section.evaluate((element) => element.style.setProperty('--sl-duration', '1s'));

	const email = section.getByLabel('Email', { exact: true });
	await email.fill('invalid');
	await expect(email).toHaveAccessibleDescription('Invalid email');
	await expect(page.getByText('Used for account updates', { exact: true })).toHaveCount(0);
	await email.fill('name@example.com');
	const success = section.getByRole('img', { name: 'Success' });
	expect(await success.evaluate((mark) => mark.getAnimations({ subtree: true }).length)).toBe(0);

	const name = section.getByLabel('Name', { exact: true });
	await name.fill('Alex');
	await section.getByRole('button', { name: 'Clear input' }).press('Enter');
	await expect(name).toBeFocused();
	await expect(section.locator('.sl-input-clear')).toHaveCSS('width', '0px');
});

import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('button states crossfade without changing the button size or accessible name', async ({
	page
}) => {
	await visit(page, '/examples');
	await page.evaluate(() => document.fonts.ready);
	const button = page.getByTestId('preview').getByRole('button', { name: 'Save changes' });
	const content = button.locator('.button-content');
	const loading = page.getByLabel('Loading', { exact: true });
	const success = page.getByLabel('Success', { exact: true });
	const dimensions = () =>
		button.evaluate((el) => {
			const { width, height } = getComputedStyle(el);
			return { width, height };
		});
	const indicatorOpacity = (pseudo: '::before' | '::after') =>
		button.evaluate((el, pseudoElement) => getComputedStyle(el, pseudoElement).opacity, pseudo);
	const idleSize = await dimensions();
	await expect(content).toHaveCSS('transition-property', 'opacity');
	await expect(content).toHaveCSS('opacity', '1');

	await loading.check();
	await expect(button).toBeDisabled();
	await expect(button).toHaveAttribute('aria-busy', 'true');
	await expect.poll(() => indicatorOpacity('::before')).toBe('1');
	await expect(content).toHaveCSS('opacity', '0');
	expect(await dimensions()).toEqual(idleSize);

	await success.check();
	await expect.poll(() => indicatorOpacity('::after')).toBe('0');
	await loading.uncheck();
	await expect(button).toBeEnabled();
	await expect(button).not.toHaveAttribute('aria-busy', 'true');
	await expect(button).toHaveAccessibleDescription('Success');
	await expect.poll(() => indicatorOpacity('::before')).toBe('0');
	await expect.poll(() => indicatorOpacity('::after')).toBe('1');
	expect(await dimensions()).toEqual(idleSize);

	await success.uncheck();
	await expect(content).toHaveCSS('opacity', '1');
	await expect.poll(() => indicatorOpacity('::after')).toBe('0');
	expect(await dimensions()).toEqual(idleSize);
});

test('button indicators remain visible in forced colors and respect reduced motion', async ({
	page
}) => {
	await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
	await visit(page, '/examples');
	const button = page.getByTestId('preview').getByRole('button', { name: 'Save changes' });
	const loading = page.getByLabel('Loading', { exact: true });
	const success = page.getByLabel('Success', { exact: true });
	await loading.check();
	const spinner = await button.evaluate((el) => {
		const style = getComputedStyle(el, '::before');
		return {
			animation: style.animationName,
			opacity: style.opacity,
			stroke: style.borderTopColor,
			gap: style.borderInlineEndColor,
			foreground: style.color
		};
	});
	expect(spinner).toMatchObject({
		animation: 'none',
		opacity: '1',
		stroke: spinner.foreground,
		gap: 'rgba(0, 0, 0, 0)'
	});
	await loading.uncheck();
	await success.check();
	expect(
		await button.evaluate((el) => {
			const style = getComputedStyle(el, '::after');
			return style.opacity === '1' && style.backgroundColor === style.color;
		})
	).toBe(true);
	await expect(button.locator('.button-content')).toHaveCSS('transition-duration', '0s');
	await expect(button).toHaveAccessibleDescription('Success');
});

test('icon-only buttons center the icon without losing their accessible name', async ({ page }) => {
	await visit(page, '/forms');
	const button = page.getByRole('button', { name: 'Edit', exact: true });
	const distance = await button.evaluate((el) => {
		const buttonRect = el.getBoundingClientRect();
		const iconRect = el.querySelector('svg')!.getBoundingClientRect();
		return Math.hypot(
			buttonRect.x + buttonRect.width / 2 - (iconRect.x + iconRect.width / 2),
			buttonRect.y + buttonRect.height / 2 - (iconRect.y + iconRect.height / 2)
		);
	});
	expect(distance).toBeLessThan(1);
});

test('press feedback moves the surface without changing the hit target', async ({ page }) => {
	await visit(page, '/forms');

	const button = page.getByRole('button', { name: 'Primary', exact: true });
	await button.hover();
	// Take the baseline after initial styles and hover have settled.
	await button.evaluate(async (element) => {
		await Promise.allSettled(element.getAnimations().map((animation) => animation.finished));
	});
	const bounds = await button.boundingBox();
	const radius = () =>
		button.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
	const rest = await radius();
	await page.mouse.down();
	await expect.poll(radius).toBeLessThan(rest);
	expect(await button.boundingBox()).toEqual(bounds);
	await page.mouse.up();
	await expect.poll(radius).toBe(rest);
	await expect(page.getByTestId('dialog-result')).toHaveText('primary');

	const toggle = page.getByRole('checkbox', { name: 'Toggle', exact: true });
	const knob = page.getByTestId('section-inputs').locator('.toggle-container .slider');
	const scale = () => knob.evaluate((el) => getComputedStyle(el, '::before').scale);
	// Firefox clears :active when the previously focused button blurs.
	await toggle.focus();
	await toggle.hover();
	const original = await scale();
	await page.mouse.down();
	await expect.poll(scale).not.toBe(original);
	await page.mouse.up();
	await expect(toggle).toBeChecked();
	await expect.poll(scale).toBe(original);
	await toggle.press('Space');
	await expect(toggle).not.toBeChecked();
	await expect
		.poll(() => knob.evaluate((el) => parseFloat(getComputedStyle(el, '::before').translate) || 0))
		.toBe(0);
});

test('reduced motion keeps the button corners and switch thumb steady while pressed', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/forms');

	const button = page.getByRole('button', { name: 'Primary', exact: true });
	await button.evaluate((element) => element.style.setProperty('--sl-duration', '2s'));
	await expect(button).toHaveCSS('transition-duration', '0s');
	await button.hover();
	const radius = await button.evaluate((el) => getComputedStyle(el).borderRadius);
	await page.mouse.down();
	await expect(button).toHaveCSS('border-radius', radius);
	await page.mouse.up();
	const toggle = page.getByRole('checkbox', { name: 'Toggle', exact: true });
	// Firefox clears :active when the previously focused button blurs.
	await toggle.focus();
	await toggle.hover();
	await page.mouse.down();
	expect(
		await toggle.evaluate((el) => getComputedStyle(el.nextElementSibling!, '::before').scale)
	).toBe('none');
	await page.mouse.up();
	await expect(toggle).toBeChecked();
});

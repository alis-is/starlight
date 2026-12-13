import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('button failure keeps the action available and follows loading', async ({ page }) => {
	await visit(page, '/examples');
	await page.evaluate(() => document.fonts.ready);
	const button = page.getByTestId('preview').getByRole('button', { name: 'Save changes' });
	const failure = page.getByLabel('Failure', { exact: true });
	const success = page.getByLabel('Success', { exact: true });
	const loading = page.getByLabel('Loading', { exact: true });
	const indicator = button.locator('.failure-indicator');
	const dimensions = () =>
		button.evaluate((element) => {
			const { width, height } = getComputedStyle(element);
			return { width, height };
		});
	const idleSize = await dimensions();

	await success.check();
	await failure.check();
	await expect(button).toHaveAccessibleDescription('Failed');
	await expect(button).toBeEnabled();
	await expect(indicator).toHaveCSS('opacity', '1');
	expect(await dimensions()).toEqual(idleSize);

	await loading.check();
	await expect(button).toBeDisabled();
	await expect(button).toHaveAttribute('aria-busy', 'true');
	await expect(button).toHaveAccessibleDescription('');
	await expect(indicator).toHaveCSS('opacity', '0');

	await loading.uncheck();
	await expect(button).toHaveAccessibleDescription('Failed');
	await expect(button).toBeEnabled();
	await expect(indicator).toHaveCSS('opacity', '1');

	await failure.uncheck();
	await expect(button).toHaveAccessibleDescription('Success');
	await expect(indicator).toHaveCSS('opacity', '0');
	expect(await dimensions()).toEqual(idleSize);
});

test('the failure mark remains visible in forced colors without motion', async ({ page }) => {
	await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
	await visit(page, '/examples');
	await page.getByLabel('Failure', { exact: true }).check();
	const button = page.getByTestId('preview').getByRole('button', { name: 'Save changes' });
	const indicator = button.locator('.failure-indicator');
	await expect(indicator).toHaveCSS('opacity', '1');
	await expect(indicator).toHaveCSS('transition-duration', '0s');
	const paint = await indicator.evaluate((element) => {
		const style = getComputedStyle(element);
		return { color: style.color, fill: style.backgroundColor, shape: style.clipPath };
	});
	expect(paint.fill).toBe(paint.color);
	expect(paint.shape).toContain('polygon(');
	await expect(button).toHaveAccessibleDescription('Failed');
});

test('Skeleton crossfades to interactive content in the reserved space', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await visit(page, '/examples?example=Skeleton');
	await page.evaluate(() => document.fonts.ready);
	const preview = page.getByTestId('preview');
	const profile = preview.getByRole('group', { name: 'Team member' });
	const slot = profile.locator('.sl-skeleton-slot').filter({ hasText: 'Jordan Lee' });
	const content = slot.locator('.sl-skeleton-content');
	const placeholder = slot.locator('.sl-skeleton');
	const link = profile.getByRole('link', { name: 'Jordan Lee' });
	await profile.evaluate((element) => element.style.setProperty('--sl-duration', '1s'));
	// Let the route and tab settle before comparing positions.
	await page
		.getByRole('tabpanel')
		.first()
		.evaluate(async (element) => {
			await Promise.all(
				[...element.getAnimations(), ...element.closest('.page')!.getAnimations()].map(
					(a) => a.finished
				)
			);
		});
	const reserved = await profile.boundingBox();
	await expect(slot).toHaveAttribute('aria-busy', 'true');
	await expect(content).toHaveAttribute('inert', '');
	await expect(link).toHaveCount(0);

	await preview.getByRole('button', { name: 'Show profile' }).click();
	await expect
		.poll(() =>
			slot.evaluate((element) =>
				Array.from(element.children).every((layer) =>
					layer
						.getAnimations()
						.some(
							(motion) => motion instanceof CSSTransition && motion.transitionProperty === 'opacity'
						)
				)
			)
		)
		.toBe(true);
	await expect(slot).toHaveAttribute('aria-busy', 'false');
	await expect(content).not.toHaveAttribute('inert');
	await expect(content).toHaveCSS('opacity', '1');
	await expect(placeholder).toBeHidden();
	await link.focus();
	await expect(link).toBeFocused();
	expect(await profile.boundingBox()).toEqual(reserved);
});

test('Skeleton reveals content immediately with reduced motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/examples?example=Skeleton');
	const preview = page.getByTestId('preview');
	const profile = preview.getByRole('group', { name: 'Team member' });
	await profile.evaluate((element) => element.style.setProperty('--sl-duration', '1s'));
	const slot = profile.locator('.sl-skeleton-slot').filter({ hasText: 'Jordan Lee' });
	const content = slot.locator('.sl-skeleton-content');
	const placeholder = slot.locator('.sl-skeleton');
	expect(
		await placeholder.evaluate((element) => getComputedStyle(element, '::before').animationName)
	).toBe('none');
	await preview.getByRole('button', { name: 'Show profile' }).click();
	await expect(content).toHaveCSS('transition-duration', '0s');
	await expect(content).toHaveCSS('opacity', '1');
	await expect(placeholder).toBeHidden();
});

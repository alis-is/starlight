import { hydrated, visit } from './visit';
import { expect, test } from '@playwright/test';

test('skeleton and content occupy the same space, including during rapid changes', async ({
	page
}) => {
	await page.setViewportSize({ width: 320, height: 680 });
	await visit(page, '/feedback#skeleton');
	const section = page.getByTestId('section-skeleton');
	const name = section.getByText('Katherine Johnson');
	const button = section.getByRole('button');
	await page.evaluate(() => document.fonts.ready);
	await expect(button).toBeVisible();
	await expect(name).toBeHidden();
	const before = (await section.boundingBox())!.height;
	await button.click();
	await expect(name).toBeVisible();
	await expect(section.locator('[aria-busy="true"]')).toHaveCount(0);
	await expect(section.locator('.sl-skeleton').first()).toBeHidden();
	expect((await section.boundingBox())!.height).toBeCloseTo(before);
	await button.press('Enter');
	await button.press('Enter');
	await expect(name).toBeVisible();
	expect((await section.boundingBox())!.height).toBeCloseTo(before);
});

test('the expander reverses cleanly and synchronizes its chevron', async ({ page }) => {
	await visit(page, '/layout');
	const toggle = page.getByRole('button', { name: 'Expander header' });
	const container = page.locator('.container-vertical');
	await toggle.press('Enter');
	await expect(toggle).toHaveAttribute('aria-expanded', 'true');
	await expect(container).not.toHaveAttribute('inert', '');
	const duration = await container.evaluate((el) => getComputedStyle(el).transitionDuration);
	expect(parseFloat(duration)).toBeGreaterThan(0);
	await expect(toggle.locator('.icon')).toHaveCSS('transition-duration', duration);
	await toggle.press('Enter');
	await toggle.press('Enter');
	await expect(container).not.toHaveCSS('height', '0px');
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await toggle.press('Enter');
	await expect(container).toHaveCSS('height', '0px');
	await expect(container).toHaveAttribute('inert', '');
});

test('Escape closes the expanded sidebar and restores focus', async ({ page }) => {
	await visit(page, '/layout');
	const nav = page.getByRole('navigation', { name: 'Starlight' });
	const toggle = nav.getByRole('button', { name: 'Starlight' });
	await expect(nav.getByRole('link', { name: 'Layout' })).toHaveAttribute('aria-current', 'page');
	await toggle.press('Enter');
	await expect(toggle).toHaveAttribute('aria-expanded', 'true');
	await page.keyboard.press('Tab');
	await page.keyboard.press('Escape');
	await expect(toggle).toBeFocused();
	await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('theme changes persist and reduced motion skips the crossfade', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/layout');
	await page.getByRole('button', { name: 'light', exact: true }).click();
	await expect(page.locator('html')).toHaveClass('light');
	expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
	await page.reload();
	await hydrated(page);
	await expect(page.locator('html')).toHaveClass('light');
});

test.describe('touch interactions', () => {
	test.use({ hasTouch: true, viewport: { width: 375, height: 720 } });
	test('page swipes respect direction and ignore vertical scrolling', async ({ page }) => {
		await visit(page, '/data#grid');
		const grid = page.getByTestId('section-grid').getByRole('grid');
		const bottomGap = await grid.evaluate((el) => {
			const third = el.querySelectorAll('[role="row"]')[3];
			return el.getBoundingClientRect().bottom - third.getBoundingClientRect().bottom;
		});
		expect(Math.abs(bottomGap)).toBeLessThan(1);
		await page.getByTestId('section-pagination').scrollIntoViewIfNeeded();
		const nav = page.getByRole('navigation', { name: 'Pagination' });
		await nav.scrollIntoViewIfNeeded();
		const result = page.getByTestId('section-pagination').locator('.result');
		const swipe = (dx: number, dy: number) =>
			nav.evaluate(
				(element, [x, y]) => {
					// WebKit exposes touch events without constructible Touch objects.
					const origin = { identifier: 1, clientX: 150, clientY: 300 };
					element.dispatchEvent(
						Object.assign(new Event('touchstart', { bubbles: true }), { touches: [origin] })
					);
					element.dispatchEvent(
						Object.assign(new Event('touchend', { bubbles: true }), {
							changedTouches: [
								{ ...origin, clientX: origin.clientX + x, clientY: origin.clientY + y }
							]
						})
					);
				},
				[dx, dy]
			);
		await swipe(-65, 4);
		await expect(result).toHaveText('Page 4');
		await swipe(-60, 130);
		await expect(result).toHaveText('Page 4');
		await swipe(65, 0);
		await expect(result).toHaveText('Page 3');
		await expect(nav.getByRole('button', { name: 'Next page' })).toHaveCSS('height', '44px');
	});
	test('mobile navigation folds away after navigation and modal actions fit', async ({ page }) => {
		await visit(page, '/layout');
		const nav = page.getByRole('navigation', { name: 'Starlight' });
		const toggle = nav.getByRole('button', { name: 'Starlight' });
		await toggle.tap();
		await nav.getByRole('link', { name: 'Overlays', exact: true }).tap();
		await expect(toggle).toHaveAttribute('aria-expanded', 'false');
		await page.getByRole('button', { name: 'Confirm', exact: true }).tap();
		const modal = page.getByRole('dialog');
		const cancel = modal.getByRole('button', { name: 'Cancel' });
		const dismiss = modal.getByRole('button', { name: 'Dismiss' });
		await expect(cancel).toHaveCSS('min-height', '44px');
		await expect(dismiss).toHaveCSS('min-width', '44px');
		await cancel.tap();
		await expect(modal).toBeHidden();
	});
});

test('density changes shrink controls and gaps without changing surrounding spacing', async ({
	page
}) => {
	await visit(page, '/layout');
	const section = page.getByTestId('section-density');
	await expect(section.locator('.sl-card')).toBeVisible();
	const size = () =>
		section.evaluate((section) => {
			const card = section.querySelector('.sl-card')!;
			return {
				outside: getComputedStyle(section).padding,
				inside: parseFloat(getComputedStyle(card).padding),
				field: card.querySelector('.sl-control')!.clientHeight,
				button: card.querySelector('button')!.clientHeight
			};
		});
	const comfortable = await size();
	await section.getByLabel('Compact spacing').check();
	const compact = await size();
	expect(compact.outside).toBe(comfortable.outside);
	for (const key of ['inside', 'field', 'button'] as const) {
		expect(compact[key]).toBeLessThan(comfortable[key]);
	}
	await section.getByLabel('Compact spacing').uncheck();
	expect(await size()).toEqual(comfortable);
});

test('content states announce loading, empty and error messages', async ({ page }) => {
	await visit(page, '/feedback#states');
	const states = page.getByTestId('section-states');
	await expect(states.getByRole('status')).toContainText('Loading observations');
	await states.getByRole('tab', { name: 'Empty' }).click();
	await expect(states.getByRole('status')).toContainText('No observations yet');
	await states.getByRole('tab', { name: 'Error' }).click();
	await expect(states.getByRole('alert')).toContainText('Couldn’t load observations');
});

import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('a timed toast pauses its countdown while hovered or focused', async ({ page }) => {
	await page.clock.install();
	await visit(page, '/feedback#toasts');
	const trigger = page.getByTestId('section-toasts').getByRole('button', { name: 'Info' });
	const notifications = page.getByRole('region', { name: 'Notifications' });
	const toast = notifications.locator('.sl-toast');
	const progress = toast.locator('.sl-toast-progress-fill');
	const dismiss = toast.getByRole('button', { name: 'Dismiss' });

	await trigger.click();
	await expect(progress).toBeVisible();
	await page.clock.fastForward(1500);
	await toast.hover();
	await dismiss.focus();

	const scale = () =>
		progress.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).a);
	await expect.poll(scale).toBeLessThan(0.8);
	const paused = await scale();
	expect(paused).toBeGreaterThan(0.4);
	await page.clock.fastForward(4500);
	await expect(toast).toBeVisible();
	expect(await scale()).toBeCloseTo(paused, 2);

	await page.mouse.move(0, 0);
	await page.clock.fastForward(4500);
	await expect(toast).toBeVisible();
	expect(await scale()).toBeCloseTo(paused, 2);

	await trigger.focus();
	await page.clock.fastForward(1200);
	await expect(toast).toBeVisible();
	await page.clock.fastForward(1700);
	await expect(toast).toHaveCount(0);
});

test('timed toasts and progress pause while the tab is hidden', async ({ page }) => {
	await page.clock.install();
	await visit(page, '/feedback#toasts');
	const trigger = page.getByTestId('section-toasts').getByRole('button', { name: 'Info' });
	const toasts = page.getByRole('region', { name: 'Notifications' }).locator('.sl-toast');
	const scale = () =>
		toasts
			.first()
			.locator('.sl-toast-progress-fill')
			.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).a);
	const setTabHidden = (hidden: boolean) =>
		page.evaluate((value) => {
			Object.defineProperty(document, 'hidden', { configurable: true, value });
			document.dispatchEvent(new Event('visibilitychange'));
		}, hidden);

	await trigger.click();
	await page.clock.fastForward(1500);
	await setTabHidden(true);
	await expect.poll(scale).toBeLessThan(0.8);
	const paused = await scale();
	expect(paused).toBeGreaterThan(0.4);

	await trigger.click();
	await page.clock.fastForward(4500);
	await expect(toasts).toHaveCount(2);
	expect(await scale()).toBeCloseTo(paused, 2);

	await setTabHidden(false);
	await page.clock.fastForward(2800);
	await expect(toasts).toHaveCount(1);
	await page.clock.fastForward(1300);
	await expect(toasts).toHaveCount(0);
});

test('a short drag resets and a horizontal swipe dismisses a persistent toast', async ({
	page
}) => {
	await visit(page, '/feedback#toasts');
	await page.getByTestId('section-toasts').getByRole('button', { name: 'Persistent' }).click();
	const toast = page.getByRole('region', { name: 'Notifications' }).locator('.sl-toast');
	// Read the drag origin after the entrance and font reflow.
	await page.evaluate(() => document.fonts.ready);
	await toast.hover();
	const bounds = await toast.boundingBox();
	if (!bounds) throw new Error('Missing toast bounds');
	const x = bounds.x + bounds.width / 2;
	const y = bounds.y + bounds.height / 2;

	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x - 25, y);
	await expect
		.poll(() => toast.evaluate((element) => getComputedStyle(element).translate))
		.toBe('-25px');
	await page.mouse.up();
	await expect
		.poll(() => toast.evaluate((element) => getComputedStyle(element).translate))
		.toBe('none');

	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x + 95, y, { steps: 4 });
	await page.mouse.up();
	await expect(toast).toHaveCount(0);
});

test('a toast action runs from the keyboard and dismisses its toast', async ({ page }) => {
	await visit(page, '/feedback#toasts');
	const notifications = page.getByRole('region', { name: 'Notifications' });
	await page.getByTestId('section-toasts').getByRole('button', { name: 'Archive draft' }).click();
	const archived = notifications.getByRole('alert').filter({ hasText: 'Draft archived.' });
	await archived.getByRole('button', { name: 'Undo' }).press('Enter');
	await expect(archived).toHaveCount(0);
	await expect(notifications.getByRole('alert')).toContainText('Draft restored.');
});

test('a persistent toast stays until dismissed and its space closes smoothly', async ({ page }) => {
	await page.clock.install();
	await visit(page, '/feedback#toasts');
	const section = page.getByTestId('section-toasts');
	const notifications = page.getByRole('region', { name: 'Notifications' });

	await section.getByRole('button', { name: 'Persistent' }).click();
	await page.clock.fastForward(4500);
	const persistent = notifications.getByRole('alert').filter({ hasText: 'Waiting for review.' });
	await expect(persistent).toBeVisible();
	await expect(notifications.locator('.sl-toast-progress')).toHaveCount(0);

	await section.getByRole('button', { name: 'Info' }).click();
	await expect(notifications.getByRole('alert')).toHaveCount(2);
	const frame = await notifications.evaluate(async (stack) => {
		stack.style.setProperty('--sl-duration', '1s');
		const [removed, next] = stack.children;
		const before = next.getBoundingClientRect().top;
		const height = removed.getBoundingClientRect().height;
		removed.querySelector('button')!.click();
		let exit: Animation | undefined;
		for (let i = 0; i < 10 && !exit; i++) {
			await new Promise(requestAnimationFrame);
			exit = removed
				.getAnimations()
				.find((animation) => Number(animation.effect?.getTiming().duration) > 0);
		}
		if (!exit) throw new Error('Missing toast exit transition');
		exit.pause();
		exit.currentTime = Number(exit.effect!.getTiming().duration) / 2;
		const result = {
			opacity: Number(getComputedStyle(removed).opacity),
			fractionClosed: (next.getBoundingClientRect().top - before) / height
		};
		exit.finish();
		return result;
	});

	expect(frame.opacity).toBeGreaterThan(0);
	expect(frame.opacity).toBeLessThan(1);
	expect(frame.fractionClosed).toBeGreaterThan(0);
	expect(frame.fractionClosed).toBeLessThan(1);
	await expect(persistent).toHaveCount(0);
	await expect(notifications.getByRole('alert')).toContainText('Just so you know.');
});

test('reduced motion hides the countdown and removes a dismissed toast immediately', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/feedback#toasts');
	await page.getByTestId('section-toasts').getByRole('button', { name: 'Info' }).click();
	const toast = page.getByRole('region', { name: 'Notifications' }).locator('.sl-toast');
	await expect(toast).toBeVisible();
	await expect(toast.locator('.sl-toast-progress')).toBeHidden();
	const removed = await toast.evaluate(async (element) => {
		element.querySelector('button')!.click();
		await new Promise(requestAnimationFrame);
		return !element.isConnected;
	});
	expect(removed).toBe(true);
});

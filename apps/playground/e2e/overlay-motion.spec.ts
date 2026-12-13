import { visit } from './visit';
import { expect, test, type Locator, type Page } from '@playwright/test';

const preview = (sample: string) => '/examples?example=' + sample + '&preview=1';

test('a closing popover moves toward its anchor and can reverse without remounting', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await visit(page, preview('Popover'));
	const trigger = page.getByRole('button', { name: 'Map layers' });
	await trigger.evaluate((button) => {
		document.documentElement.style.setProperty('--sl-duration', '800ms');
		Object.assign(button.parentElement!.style, { position: 'fixed', bottom: '8px', right: '8px' });
	});
	await trigger.press('Enter');
	const popover = page.locator('.sl-popover');
	await expect(popover).toHaveAttribute('data-side', 'top');
	await expect(popover).toHaveCSS('opacity', '1');
	const result = await popover.evaluate(async (panel) => {
		const trigger = panel.previousElementSibling!.querySelector('button')!;
		const nextFrame = () => new Promise(requestAnimationFrame);
		const opacityTransition = () =>
			panel
				.getAnimations()
				.find(
					(animation) =>
						'transitionProperty' in animation && animation.transitionProperty === 'opacity'
				);
		document.activeElement?.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
		);
		await nextFrame();
		const fade = opacityTransition();
		if (!fade) throw new Error('Missing popover exit transition');
		// Let the compositor advance naturally. Firefox reverses CSS transitions
		// against the timeline even when their WAAPI currentTime is overridden.
		while (Number(getComputedStyle(panel).opacity) > 0.6 && fade.playState !== 'finished') {
			await nextFrame();
		}
		const opacity = Number(getComputedStyle(panel).opacity);
		const offset = parseFloat(getComputedStyle(panel).translate.split(' ')[1]);
		const inert = panel.inert;
		const restored = document.activeElement === trigger;
		trigger.click();
		// Read the first keyframe, independent of how far the compositor has
		// advanced by the time the test gets another animation frame.
		await nextFrame();
		const reversal = opacityTransition()?.effect as KeyframeEffect | undefined;
		return {
			opacity,
			offset,
			inert,
			restored,
			reused: panel.isConnected && !panel.inert,
			reversedFrom: Number(reversal?.getKeyframes()[0].opacity)
		};
	});
	expect(result.inert && result.restored && result.reused).toBe(true);
	expect(result.opacity).toBeGreaterThan(0);
	expect(result.opacity).toBeLessThan(1);
	expect(result.offset).toBeGreaterThan(0);
	expect(result.offset).toBeLessThan(4);
	expect(Math.abs(result.reversedFrom - result.opacity)).toBeLessThan(0.15);
	await expect(popover).toHaveCSS('opacity', '1');
	await page.keyboard.press('Escape');
	await expect(popover).toHaveCount(0);
});

test('outside focus remains on the clicked control and reduced motion removes the popover', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, preview('Popover'));
	const trigger = page.getByRole('button', { name: 'Map layers' });
	await trigger.evaluate((button) => {
		const outside = document.createElement('button');
		outside.textContent = 'Outside control';
		button.parentElement!.before(outside);
	});
	await trigger.press('Enter');
	const outside = page.getByRole('button', { name: 'Outside control' });
	await outside.evaluate((button) => {
		button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
		button.focus();
	});
	await expect(page.locator('.sl-popover')).toHaveCount(0);
	await expect(outside).toBeFocused();
});

test('a tall popover flips and fits as its anchor moves', async ({ page }) => {
	await page.setViewportSize({ width: 1000, height: 680 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, preview('Popover'));
	const trigger = page.getByRole('button', { name: 'Map layers' });
	await trigger.evaluate((button) => {
		Object.assign(button.parentElement!.style, { position: 'fixed', top: '8px', left: '8px' });
	});
	await trigger.press('Enter');
	const popover = page.getByRole('dialog', { name: 'Map layers' });
	await popover.evaluate((panel) => {
		const spacer = document.createElement('div');
		spacer.style.height = '100vh';
		panel.append(spacer);
	});
	await expect(popover).toHaveAttribute('data-side', 'bottom');
	await expect
		.poll(async () => {
			const { y, height } = (await popover.boundingBox())!;
			return y + height;
		})
		.toBeCloseTo(672);

	await trigger.evaluate((button) => {
		Object.assign(button.parentElement!.style, { top: 'auto', bottom: '8px' });
		window.dispatchEvent(new Event('resize'));
	});
	await expect(popover).toHaveAttribute('data-side', 'top');
	await expect.poll(async () => (await popover.boundingBox())!.y).toBeCloseTo(8);
});

test('a popover follows its anchor while its drawer is opening', async ({ page }) => {
	await page.setViewportSize({ width: 1000, height: 680 });
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await visit(page, preview('Drawer'));
	await page.evaluate(() => document.documentElement.style.setProperty('--sl-duration', '800ms'));
	await page.getByRole('button', { name: 'Open filters' }).press('Enter');
	const drawer = page.getByRole('dialog', { name: 'Observation filters' }).locator('.sl-drawer');
	const details = drawer.getByRole('button', { name: 'Filter details' });
	await details.evaluate((button: HTMLButtonElement) => button.click());
	const popover = page.getByRole('dialog', { name: 'Filter details' });
	await expect(popover).toBeVisible();
	await expect(drawer).toHaveCSS('translate', '0px');
	await expect
		.poll(async () => Math.abs((await popover.boundingBox())!.x - (await details.boundingBox())!.x))
		.toBeLessThan(1);
});

test.describe('mobile sheets', () => {
	test.use({ hasTouch: true, viewport: { width: 390, height: 720 } });

	test('a picker resists a short swipe and dismisses on a committed swipe', async ({
		page,
		browserName
	}) => {
		test.skip(browserName !== 'chromium', 'Native touch input uses the Chrome DevTools Protocol.');
		await visit(page, preview('DatePicker'));
		const trigger = page.getByRole('button', { name: 'Choose date' });
		await trigger.press('Enter');
		const sheet = page.getByRole('dialog', { name: 'Choose date' });
		await expect(sheet).toHaveCSS('opacity', '1');

		const short = await startSwipe(page, sheet);
		await short.move(28);
		const offset = await sheet.evaluate((panel) =>
			parseFloat(getComputedStyle(panel).getPropertyValue('--_sheet-drag'))
		);
		expect(offset).toBeGreaterThan(0);
		expect(offset).toBeLessThan(28);
		await short.end();
		await expect(sheet).toHaveCSS('translate', '0px');

		const long = await startSwipe(page, sheet);
		await long.move(135);
		await long.end();
		await expect(sheet).toBeHidden();
		await expect(trigger).toBeFocused();
	});

	test('a second pull continues from the position of a settling sheet', async ({
		page,
		browserName
	}) => {
		test.skip(browserName !== 'chromium', 'Native touch input uses the Chrome DevTools Protocol.');
		await page.emulateMedia({ reducedMotion: 'no-preference' });
		await visit(page, preview('DatePicker'));
		await page.evaluate(() =>
			document.documentElement.style.setProperty('--sl-duration', '1200ms')
		);
		const trigger = page.getByRole('button', { name: 'Choose date' });
		await trigger.press('Enter');
		const sheet = page.getByRole('dialog', { name: 'Choose date' });
		await expect(sheet).toHaveCSS('opacity', '1');
		const first = await startSwipe(page, sheet);
		await first.move(90);
		await first.cancel();

		await sheet.evaluate((panel) => {
			panel.addEventListener(
				'touchmove',
				() => (panel.dataset.dragStart = getComputedStyle(panel).translate.split(' ')[1]),
				{ capture: true, once: true }
			);
		});
		const second = await startSwipe(page, sheet);
		await second.move(18);
		const [before, after] = await sheet.evaluate((panel) => [
			parseFloat(panel.dataset.dragStart!),
			parseFloat(getComputedStyle(panel).getPropertyValue('--_sheet-drag'))
		]);
		expect(before).toBeGreaterThan(0);
		expect(after - before).toBeCloseTo(150 * Math.log1p(18 / 150));
		await second.cancel();
		await expect(sheet).toHaveCSS('translate', '0px');
		await expect(sheet).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(trigger).toBeFocused();
	});

	test('drawer scrolling takes priority and a dirty dialog asks before swiping away', async ({
		page,
		browserName
	}) => {
		test.skip(browserName !== 'chromium', 'Native touch input uses the Chrome DevTools Protocol.');
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await visit(page, preview('Drawer'));
		const trigger = page.getByRole('button', { name: 'Open filters' });
		await trigger.press('Enter');
		const drawer = page.getByRole('dialog', { name: 'Observation filters' });
		const body = drawer.locator('.sl-drawer > .body');
		await body.evaluate((node) => {
			node.firstElementChild!.setAttribute('style', 'min-height: 1200px');
			node.scrollTop = 320;
		});
		const scroll = await startSwipe(page, body);
		await scroll.move(120);
		await scroll.end();
		await expect(drawer).toBeVisible();
		await expect.poll(() => body.evaluate((node) => node.scrollTop)).toBeLessThan(320);

		const drawerSwipe = await startSwipe(page, drawer.locator('header'));
		await drawerSwipe.move(130);
		await drawerSwipe.end();
		await expect(trigger).toBeFocused();

		await visit(page, preview('GuardedDialog'));
		const edit = page.getByRole('button', { name: 'Edit collection' });
		await edit.press('Enter');
		const dialog = page.getByRole('dialog', { name: 'Edit collection' });
		const field = dialog.getByLabel('Collection title');
		await field.fill('New draft');
		const guard = page.getByRole('alertdialog', { name: 'Discard unsaved changes?' });
		const swipe = await startSwipe(page, dialog.locator('.heading'));
		await swipe.move(135);
		await swipe.end();
		await expect(guard.getByRole('button', { name: 'Keep editing' })).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(field).toBeFocused();
		await expect(field).toHaveValue('New draft');
	});

	test('sheets follow the visual viewport as an onscreen keyboard opens and closes', async ({
		page
	}) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await visit(page, preview('Popover'));
		await page.getByRole('button', { name: 'Map layers' }).press('Enter');
		const sheet = page.getByRole('dialog', { name: 'Map layers' });
		await expect(sheet).toBeVisible();
		const bottom = async () => {
			const bounds = (await sheet.boundingBox())!;
			return bounds.y + bounds.height;
		};
		await expect.poll(bottom).toBeCloseTo(720);
		await page.evaluate(() => {
			const viewport = window.visualViewport!;
			Object.defineProperty(viewport, 'height', { configurable: true, value: 430 });
			viewport.dispatchEvent(new Event('resize'));
		});
		await expect.poll(bottom).toBeCloseTo(430);
		await expect(sheet.getByRole('button', { name: 'Done' })).toBeInViewport();
		await page.evaluate(() => {
			const viewport = window.visualViewport!;
			Reflect.deleteProperty(viewport, 'height');
			viewport.dispatchEvent(new Event('resize'));
		});
		await expect.poll(bottom).toBeCloseTo(720);
	});

	test('a nested sheet interrupts the drawer gesture and keeps focused fields above the keyboard', async ({
		page,
		browserName
	}) => {
		test.skip(browserName !== 'chromium', 'Native touch input uses the Chrome DevTools Protocol.');
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await visit(page, preview('Drawer'));
		const opener = page.getByRole('button', { name: 'Open filters' });
		await opener.press('Enter');
		const drawer = page.getByRole('dialog', { name: 'Observation filters' });
		const panel = drawer.locator('.sl-drawer');
		const details = drawer.getByRole('button', { name: 'Filter details' });
		const first = await startSwipe(page, panel.locator('header'));
		await first.move(45);
		await expect(panel).toHaveAttribute('data-sheet-dragging', '');
		await details.evaluate((button: HTMLButtonElement) => {
			button.focus();
			button.click();
		});
		const sheet = page.getByRole('dialog', { name: 'Filter details' });
		await expect(sheet).toBeVisible();
		await expect(panel).not.toHaveAttribute('data-sheet-dragging', '');
		await first.end();
		await expect(sheet).toBeVisible();

		const field = sheet.getByLabel('Filter name');
		await field.fill('Winter observations');
		await field.evaluate((input) => {
			const spacer = document.createElement('div');
			spacer.style.height = '24rem';
			input.closest('.details')?.prepend(spacer);
		});
		await page.evaluate(() => {
			const viewport = window.visualViewport!;
			Object.defineProperties(viewport, {
				offsetLeft: { configurable: true, value: 20 },
				offsetTop: { configurable: true, value: 30 },
				width: { configurable: true, value: 350 },
				height: { configurable: true, value: 300 }
			});
			viewport.dispatchEvent(new Event('resize'));
		});
		await expect
			.poll(async () => {
				const { x, y, width, height } = (await sheet.boundingBox())!;
				return [x, Math.round(width), Math.round(y + height)];
			})
			.toEqual([20, 350, 330]);
		await expect
			.poll(async () => {
				const { y, height } = (await field.boundingBox())!;
				return y >= 30 && y + height <= 330;
			})
			.toBe(true);
		expect(await sheet.evaluate((panel) => panel.scrollTop)).toBeGreaterThan(0);
		await expect(field).toBeFocused();
		await expect(field).toHaveValue('Winter observations');

		await page.keyboard.press('Escape');
		await expect(sheet).toBeHidden();
		await expect(details).toBeFocused();
		await expect(drawer).toBeVisible();
		await page.evaluate(() => {
			const viewport = window.visualViewport!;
			Reflect.deleteProperty(viewport, 'offsetLeft');
			Reflect.deleteProperty(viewport, 'offsetTop');
			Reflect.deleteProperty(viewport, 'width');
			Reflect.deleteProperty(viewport, 'height');
			viewport.dispatchEvent(new Event('resize'));
		});
		await expect
			.poll(async () => {
				const { y, height } = (await panel.boundingBox())!;
				return y + height;
			})
			.toBeCloseTo(720);
		await page.keyboard.press('Escape');
		await expect(opener).toBeFocused();
	});
});

async function startSwipe(page: Page, target: Locator) {
	const session = await page.context().newCDPSession(page);
	const { x, y, width, height } = (await target.boundingBox())!;
	const point = { x: x + Math.min(width / 2, 45), y: y + Math.min(height / 2, 18) };
	await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
	const finish = async (type: 'touchEnd' | 'touchCancel') => {
		await session.send('Input.dispatchTouchEvent', { type, touchPoints: [] });
		await session.detach();
	};
	return {
		move: (distance: number) =>
			session.send('Input.dispatchTouchEvent', {
				type: 'touchMove',
				touchPoints: [{ x: point.x, y: point.y + distance }]
			}),
		end: () => finish('touchEnd'),
		cancel: () => finish('touchCancel')
	};
}

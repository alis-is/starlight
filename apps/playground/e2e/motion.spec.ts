import { visit } from './visit';
import { expect, test, type Locator } from '@playwright/test';

test('removing the middle item closes the gap while the correct row fades away', async ({
	page
}) => {
	await visit(page, '/data');
	const list = page.getByTestId('section-list');
	// Inspect an intermediate frame deterministically, even on a busy CI worker.
	const frame = await list.evaluate(async (section) => {
		section.style.setProperty('--sl-duration', '1s');
		const [, removed, next] = section.querySelectorAll('li');
		const button = removed.querySelector('button')!;
		const relativeTop = () =>
			next.getBoundingClientRect().top - section.getBoundingClientRect().top;
		const before = relativeTop();
		const height = removed.offsetHeight;
		button.focus();
		button.click();
		let animation: Animation | undefined;
		for (let i = 0; i < 10 && !animation; i++) {
			await new Promise(requestAnimationFrame);
			animation = removed.getAnimations().find((a) => Number(a.effect?.getTiming().duration) > 0);
		}
		if (!animation) throw new Error('Missing list exit transition');
		animation.pause();
		animation.currentTime = Number(animation.effect!.getTiming().duration) / 2;
		const result = {
			text: removed.textContent?.trim(),
			inert: removed.inert,
			opacity: Number(getComputedStyle(removed).opacity),
			fractionClosed: (before - relativeTop()) / height,
			focused: next.contains(document.activeElement)
		};
		animation.finish();
		return result;
	});
	expect(frame.text).toBe('Ship v0.1');
	expect(frame.inert).toBe(true);
	expect(frame.focused).toBe(true);
	expect(frame.opacity).toBeGreaterThan(0);
	expect(frame.opacity).toBeLessThan(1);
	expect(frame.fractionClosed).toBeGreaterThan(0);
	expect(frame.fractionClosed).toBeLessThan(1);
	await expect(list.locator('li')).toHaveText(['Write docs', 'Star the repo']);
});

test('filter reversals and duplicate items preserve the surviving row', async ({ page }) => {
	await visit(page, '/data');
	const list = page.getByTestId('section-list');
	await list.getByLabel('New item').fill('Write docs');
	await list.getByLabel('New item').press('Enter');
	const buttons = list.getByRole('button', { name: 'Remove item' });
	await expect(buttons).toHaveCount(4);
	const id = await buttons.last().getAttribute('aria-describedby');
	const search = list.getByLabel('Search list');
	await search.fill('missing');
	await search.fill('docs');
	await expect(buttons).toHaveCount(2);
	await buttons.first().press('Enter');
	await expect(buttons).toHaveCount(1);
	await expect(buttons).toHaveAttribute('aria-describedby', id!);
	await expect(buttons).toBeFocused();
	await search.clear();
	await expect(list.locator('li')).toHaveText(['Ship v0.1', 'Star the repo', 'Write docs']);
});

test('reduced motion and a zero duration both remove rows immediately', async ({ page }) => {
	await visit(page, '/data');
	const list = page.getByTestId('section-list');
	for (const reduced of [false, true]) {
		await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
		const removed = await list.evaluate(async (section, reduce) => {
			section.style.setProperty('--sl-duration', reduce ? '500ms' : '0s');
			const row = section.querySelector('li')!;
			row.querySelector('button')!.click();
			// WebKit can deliver the zero-duration animation's finish event after rAF.
			for (let i = 0; row.isConnected && i < 3; i++) {
				await new Promise(requestAnimationFrame);
				if (row.getAnimations().some((a) => Number(a.effect?.getTiming().duration) > 0))
					return false;
			}
			return !row.isConnected;
		}, reduced);
		expect(removed).toBe(true);
	}
});

test('consecutive file removals restore focus and allow the same file again', async ({ page }) => {
	await visit(page, '/forms');

	const section = page.getByTestId('section-file');
	const input = section.locator('input[type="file"]');
	const files = ['a', 'b', 'c'].map((name) => ({
		name: name + '.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from(name)
	}));
	await input.setInputFiles(files);
	await section.getByRole('button', { name: 'Remove b.txt', exact: true }).press('Enter');
	await expect(section.getByRole('button', { name: 'Remove c.txt', exact: true })).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(section.getByRole('button', { name: 'Remove a.txt', exact: true })).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(input).toHaveValue('');
	await expect(section.locator('.input-wrap')).toBeFocused();
	await input.setInputFiles(files[0]);
	await expect(section.locator('.file-name')).toHaveText(['a.txt']);
});

test('the tab indicator follows a programmatic change on a narrow screen', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 720 });
	await visit(page, '/layout');
	await page.getByRole('button', { name: 'Show details' }).click();
	const details = page.getByRole('tab', { name: 'Details' });
	await expect(details).toHaveAttribute('aria-selected', 'true');
	await expectLabelUnderline(details);
});

async function expectLabelUnderline(tab: Locator) {
	await expect
		.poll(() =>
			tab.evaluate((element) => {
				const line = element.querySelector('.sl-tab-indicator')!.getBoundingClientRect();
				const range = document.createRange();
				range.selectNodeContents(element.firstElementChild!);
				const text = range.getBoundingClientRect();
				return Math.max(Math.abs(line.left - text.left), Math.abs(line.right - text.right));
			})
		)
		.toBeLessThan(1);
}

test('the tab underline tracks label width across typography and viewport changes', async ({
	page
}) => {
	await visit(page, '/examples');
	const tabs = page.getByRole('tablist', { name: 'Component' });
	const empty = tabs.getByRole('tab', { name: 'EmptyState' });
	await empty.click();
	await expectLabelUnderline(empty);
	await tabs.evaluate((element) => {
		element.style.fontSize = '19.5px';
		element.style.setProperty('--spacing', '23px');
	});
	await expectLabelUnderline(empty);
	await page.setViewportSize({ width: 360, height: 720 });
	await expect(empty.locator('span').first()).toBeInViewport({ ratio: 1 });
	await expectLabelUnderline(empty);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await empty.press('Home');
	const button = tabs.getByRole('tab', { name: 'Button' });
	await expectLabelUnderline(button);
	expect(
		await button.locator('.sl-tab-indicator').evaluate((node) => node.getAnimations().length)
	).toBe(0);
});

test('tab overflow cues follow scrolling and RTL navigation follows the visual order', async ({
	page
}) => {
	await page.setViewportSize({ width: 375, height: 720 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/examples');
	const tabs = page.getByRole('tablist', { name: 'Component' });
	const first = tabs.getByRole('tab', { name: 'Button', exact: true });
	const second = tabs.getByRole('tab', { name: 'Input', exact: true });
	const last = tabs.getByRole('tab', { name: 'EmptyState', exact: true });
	await expect(tabs).toHaveClass(/more-end/);
	await expect(tabs).not.toHaveClass(/more-start/);
	await expect(tabs).toHaveCSS('mask-image', /linear-gradient/);
	await first.press('End');
	await expect(last).toBeFocused();
	await expect(tabs).toHaveClass(/more-start/);
	await expect(tabs).not.toHaveClass(/more-end/);
	await last.press('Home');
	await expect(first).toBeFocused();
	await tabs.evaluate((node) => (node.dir = 'rtl'));
	await first.press('ArrowLeft');
	await expect(second).toBeFocused();
	await expectLabelUnderline(second);
	await second.press('ArrowRight');
	await expect(first).toBeFocused();
	await first.press('ArrowRight');
	await expect(last).toBeFocused();
	await expect(last.locator('span').first()).toBeInViewport({ ratio: 1 });
	await expectLabelUnderline(last);
	await page.setViewportSize({ width: 1100, height: 820 });
	await expect(tabs).not.toHaveClass(/more-(start|end)/);
	await expect(tabs).toHaveCSS('mask-image', 'none');
});

test('switching tabs mid-flight carries the visible underline into the new animation', async ({
	page
}) => {
	await visit(page, '/layout');
	const overview = page.getByRole('tab', { name: 'Overview' });
	await overview.focus();
	const delta = await overview.evaluate(async (start) => {
		const tabs = start.parentElement!;
		tabs.style.setProperty('--sl-duration', '2s');
		const marker = () => tabs.querySelector('.sl-tab-indicator')!;
		const next = tabs.querySelectorAll('button')[1];
		next.click();
		await new Promise(requestAnimationFrame);
		const motion = marker().getAnimations()[0];
		motion.currentTime = 600;
		const mid = marker().getBoundingClientRect();
		start.click();
		await new Promise(requestAnimationFrame);
		marker().getAnimations()[0].currentTime = 0;
		const from = marker().getBoundingClientRect();
		return Math.max(Math.abs(mid.left - from.left), Math.abs(mid.width - from.width));
	});
	expect(delta).toBeLessThan(1);
});

test('an async error grows a dialog from its previous height and releases the size afterwards', async ({
	page
}) => {
	await visit(page, '/overlays');
	await page.getByRole('button', { name: 'Async' }).press('Enter');
	const dialog = page.getByRole('dialog', { name: 'Save observation log' });
	const panel = dialog.locator('.sl-dialog-panel');
	await dialog.getByLabel('Log name').fill('December');
	await dialog.getByLabel('Simulate a failure').check();
	await panel.evaluate((el) => (el as HTMLElement).style.setProperty('--sl-duration', '2s'));
	await dialog.getByLabel('Log name').press('Enter');
	await expect(dialog.getByRole('alert')).toContainText('Save failed.');
	await expect
		.poll(() =>
			panel.evaluate((el) =>
				el
					.getAnimations()
					.some((a) => (a.effect as KeyframeEffect).getKeyframes().some((k) => k.height))
			)
		)
		.toBe(true);
	const growth = await panel.evaluate((el) => {
		const anim = el
			.getAnimations()
			.find((a) => (a.effect as KeyframeEffect).getKeyframes().some((k) => k.height))!;
		anim.pause();
		anim.currentTime = 0;
		const before = el.getBoundingClientRect().height;
		anim.finish();
		return el.getBoundingClientRect().height - before;
	});
	expect(growth).toBeGreaterThan(1);
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
});

test('resizing a step panel keeps the next change continuous and respects reduced motion', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await visit(page, '/examples?example=Stepper&preview=1');
	const panel = page.locator('.step-panel');
	await expect(panel).toBeVisible();
	const result = await panel.evaluate(async (panel) => {
		panel.style.setProperty('--sl-duration', '2s');
		const frame = () => new Promise(requestAnimationFrame);
		const child = panel.firstElementChild as HTMLElement;
		await document.fonts.ready;
		const target = (size: number) => (child.style.paddingBottom = size + 'px');
		await frame();
		await frame();
		const initial = panel.getBoundingClientRect().height;
		target(100);
		await frame();
		await frame();
		const resize = panel.getAnimations()[0];
		if (!resize) throw new Error('Missing layout transition');
		resize.pause();
		resize.currentTime = Number(resize.effect!.getTiming().duration) / 2;
		const middle = panel.getBoundingClientRect().height;
		target(20);
		await frame();
		await frame();
		const reversal = panel.getAnimations()[0];
		reversal.pause();
		reversal.currentTime = 0;
		const start = panel.getBoundingClientRect().height;
		reversal.finish();
		return { initial, middle, start, final: panel.getBoundingClientRect().height };
	});
	expect(result.middle).toBeGreaterThan(result.initial);
	expect(result.middle).toBeLessThan(result.initial + 100);
	expect(result.start).toBeCloseTo(result.middle, 0);
	expect(result.final).toBeCloseTo(result.initial + 20, 0);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.getByRole('button', { name: 'Continue' }).press('Enter');
	await expect(panel).toBeFocused();
	expect(
		await panel.evaluate(
			(panel) =>
				panel.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length
		)
	).toBe(0);
});

test('the command palette keeps keyboard selection visible in forced colors', async ({ page }) => {
	await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
	test.skip(
		!(await page.evaluate(() => matchMedia('(forced-colors:active)').matches)),
		'Forced colors emulation is unavailable'
	);
	await visit(page, '/examples?example=CommandPalette&preview=1');
	const trigger = page.getByRole('button', { name: 'Open commands' });
	await trigger.press('Enter');
	const input = page.getByRole('dialog').getByRole('combobox');
	await expect(input).toBeFocused();
	await input.press('ArrowDown');
	const selected = page.getByRole('option', { selected: true });
	await expect(selected).toBeInViewport();
	const other = page.getByRole('option', { selected: false }).first();
	await expect(selected).not.toHaveCSS(
		'background-color',
		await other.evaluate((el) => getComputedStyle(el).backgroundColor)
	);
	expect(
		await selected.evaluate(
			(option) => getComputedStyle(option).backgroundColor !== getComputedStyle(option).color
		)
	).toBe(true);
	await expect(input).toHaveAttribute(
		'aria-activedescendant',
		(await selected.getAttribute('id'))!
	);
	await input.press('Escape');
	await expect(trigger).toBeFocused();
});

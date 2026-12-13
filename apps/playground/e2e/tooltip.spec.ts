import { visit } from './visit';
import { expect, test } from '@playwright/test';

const description = "I'm a tooltip";

test('hover is delayed and the tooltip stays open as the pointer crosses the gap', async ({
	page
}) => {
	await page.clock.install({ time: new Date('2026-01-01T10:00:00Z') });
	await visit(page, '/feedback');
	const section = page.getByTestId('section-progress');
	const trigger = section.locator('.sl-tooltip');
	const tooltip = section.getByRole('tooltip');
	await expect(trigger).toHaveAttribute('tabindex', '0');
	await page.clock.pauseAt(new Date('2026-01-01T11:00:00Z'));

	await trigger.hover();
	await expect(tooltip).toBeHidden();
	await page.clock.runFor(200);
	await expect(tooltip).toBeHidden();
	await page.clock.runFor(300);
	await expect(tooltip).toHaveText(description);
	const bounds = (await tooltip.boundingBox())!;
	const gap =
		(await tooltip.getAttribute('data-placement')) === 'bottom'
			? bounds.y - 3
			: bounds.y + bounds.height + 3;
	await page.mouse.move(bounds.x + bounds.width / 2, gap);
	await expect(tooltip).toBeVisible();
	await tooltip.hover();
	await expect(tooltip).toBeVisible();

	await page.keyboard.press('Escape');
	await expect(tooltip).toBeHidden();
	await page.mouse.move(0, 0);
	await trigger.hover();
	await page.clock.runFor(500);
	await expect(tooltip).toBeVisible();
	await page.mouse.move(0, 0);
	await expect(tooltip).toBeHidden();
});

test('keyboard focus opens immediately and preserves the trigger description and focus', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.clock.install({ time: new Date('2026-01-01T10:00:00Z') });
	await visit(page, '/feedback');
	const section = page.getByTestId('section-progress');
	const wrapper = section.locator('.sl-tooltip');
	const tooltip = section.getByRole('tooltip');
	await expect(wrapper).toHaveAccessibleDescription(description);
	await page.clock.pauseAt(new Date('2026-01-01T11:00:00Z'));

	await section.getByRole('button', { name: '+10' }).focus();
	await page.keyboard.press('Tab');
	await expect(wrapper).toBeFocused();
	await expect(tooltip).toBeVisible();
	await expect(tooltip.locator('span')).toHaveCSS('animation-name', 'none');
	await page.keyboard.press('Escape');
	await expect(tooltip).toBeHidden();
	await expect(wrapper).toBeFocused();

	await wrapper.evaluate((element) => {
		const label = document.createElement('span');
		label.id = 'save-draft-description';
		label.hidden = true;
		label.textContent = 'Stores changes locally.';
		const button = document.createElement('button');
		button.textContent = 'Save draft';
		button.setAttribute('aria-describedby', label.id);
		element.prepend(button, label);
	});
	const button = wrapper.getByRole('button', { name: 'Save draft' });
	await expect(wrapper).not.toHaveAttribute('tabindex', '0');
	await expect(button).toHaveAccessibleDescription(`Stores changes locally. ${description}`);
	await button.focus();
	await expect(tooltip).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(tooltip).toBeHidden();
	await expect(button).toBeFocused();
});

test('a tooltip flips and shifts away from viewport edges when its trigger moves', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.setViewportSize({ width: 360, height: 640 });
	await visit(page, '/feedback');
	const section = page.getByTestId('section-progress');
	const trigger = section.locator('.sl-tooltip');
	const tooltip = section.getByRole('tooltip');
	await expect(trigger).toHaveAttribute('tabindex', '0');
	await trigger.evaluate((element) => {
		Object.assign(element.style, { position: 'fixed', right: '2px', top: '2px', zIndex: '70' });
	});
	await trigger.focus();
	await expect(tooltip).toHaveAttribute('data-placement', 'bottom');
	const anchor = (await trigger.boundingBox())!;
	const bounds = (await tooltip.boundingBox())!;
	expect(bounds.y).toBeGreaterThan(anchor.y + anchor.height);
	expect(bounds.x + bounds.width).toBeLessThanOrEqual(352);

	await trigger.evaluate((element) => {
		Object.assign(element.style, { top: 'auto', bottom: '2px', right: 'auto', left: '2px' });
	});
	await page.setViewportSize({ width: 320, height: 600 });
	await expect(tooltip).toHaveAttribute('data-placement', 'top');
	const movedAnchor = (await trigger.boundingBox())!;
	const movedBounds = (await tooltip.boundingBox())!;
	expect(movedBounds.y + movedBounds.height).toBeLessThan(movedAnchor.y);
	expect(movedBounds.x).toBeGreaterThanOrEqual(8);
});

import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('collapsed navigation shows labels on keyboard focus and pointer hover', async ({ page }) => {
	await visit(page, '/');
	const nav = page.getByRole('navigation', { name: 'Starlight' });
	const toggle = nav.getByRole('button', { name: 'Starlight' });
	const overview = nav.getByRole('link', { name: 'Overview', exact: true });
	const forms = nav.getByRole('link', { name: 'Forms', exact: true });
	const tooltip = nav.getByRole('tooltip');

	await expect(overview).toHaveAttribute('aria-current', 'page');
	await toggle.focus();
	await page.keyboard.press('Tab');
	await expect(overview).toBeFocused();
	await expect(tooltip).toHaveText('Overview');
	await expect(overview).toHaveAccessibleDescription('Overview');

	await page.keyboard.press('Escape');
	await expect(tooltip).toBeHidden();
	await expect(overview).toBeFocused();

	await page.keyboard.press('Tab');
	await expect(tooltip).toHaveText('Examples');
	await page.keyboard.press('Tab');
	await expect(tooltip).toHaveText('Forms');
	await page.keyboard.press('Enter');
	await expect(forms).toHaveAttribute('aria-current', 'page');

	await overview.hover();
	await expect(tooltip).toHaveText('Overview');
	await tooltip.hover();
	await expect(tooltip).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(tooltip).toBeHidden();

	await toggle.press('Enter');
	await expect(toggle).toHaveAttribute('aria-expanded', 'true');
	await forms.hover();
	await expect(tooltip).toBeHidden();
});

test('the active indicator moves as the route changes and respects reduced motion', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await visit(page, '/');
	const nav = page.getByRole('navigation', { name: 'Starlight' });
	const forms = nav.getByRole('link', { name: 'Forms', exact: true });
	const indicator = nav.locator('.active-indicator.visible');
	const y = () => indicator.evaluate((element) => element.getBoundingClientRect().top);
	const start = await y();
	await nav.evaluate((element) => element.style.setProperty('--sl-duration', '1s'));

	await forms.click();
	await expect(forms).toHaveAttribute('aria-current', 'page');
	await expect
		.poll(() =>
			indicator.evaluate((element) =>
				element.getAnimations().some((animation) => animation instanceof CSSTransition)
			)
		)
		.toBe(true);
	await expect.poll(y).toBeGreaterThan(start);

	await page.emulateMedia({ reducedMotion: 'reduce' });
	await expect(indicator).toHaveCSS('transition-property', 'none');
	const about = nav.getByRole('link', { name: 'About', exact: true });
	await about.click();
	await expect(about).toHaveAttribute('aria-current', 'page');
	await expect.poll(y).toBeGreaterThan(start);
});

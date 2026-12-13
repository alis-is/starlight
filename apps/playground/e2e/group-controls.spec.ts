import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('segmented radios wrap past disabled choices and submit and reset through a form', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/examples?example=SegmentedControl&preview=1');
	const form = page.getByRole('form', { name: 'Calendar preferences' });
	const group = form.getByRole('radiogroup', { name: 'Calendar view' });
	const day = group.getByRole('radio', { name: 'Day' });
	const month = group.getByRole('radio', { name: 'Month' });

	await expect(day).toBeChecked();
	await page.evaluate(() => document.fonts.ready.then(() => undefined));
	for (const label of await group.locator('.label').all()) {
		const lines = await label.evaluate(
			(el) => el.offsetHeight / parseFloat(getComputedStyle(el).lineHeight)
		);
		expect(lines).toBeLessThan(1.1);
	}
	await expect(group.getByRole('radio', { name: 'Week' })).toBeDisabled();
	await day.press('ArrowRight');
	await expect(month).toBeFocused();
	await expect(month).toBeChecked();
	await expect(day).not.toBeChecked();
	await month.press('ArrowRight');
	await expect(day).toBeChecked();
	await day.press('End');
	await expect(month).toBeChecked();

	await form.getByRole('button', { name: 'Apply view' }).click();
	await expect(form.getByRole('status')).toHaveText('Calendar view saved: month');
	await form.evaluate((element) => {
		element.addEventListener('reset', (event) => event.preventDefault(), { once: true });
	});
	await form.getByRole('button', { name: 'Reset view' }).click();
	await expect(month).toBeChecked();
	await form.getByRole('button', { name: 'Reset view' }).click();
	await expect(day).toBeChecked();
	await form.getByRole('button', { name: 'Apply view' }).click();
	await expect(form.getByRole('status')).toHaveText('Calendar view saved: day');
	expect(
		await group.locator('.indicator').evaluate((element) => element.getAnimations().length)
	).toBe(0);
});

test('the segmented selection indicator slides toward the focused option', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await visit(page, '/examples?example=SegmentedControl&preview=1');
	const group = page.getByRole('radiogroup', { name: 'Calendar view' });
	const indicator = group.locator('.indicator');
	await expect(indicator).toHaveClass(/visible/);
	await group.evaluate((element) => {
		element.style.setProperty('--sl-duration', '1200ms');
	});
	await group.getByRole('radio', { name: 'Day' }).press('ArrowRight');
	await expect
		.poll(() =>
			indicator.evaluate((element) =>
				element
					.getAnimations()
					.some(
						(animation) =>
							'transitionProperty' in animation && animation.transitionProperty === 'transform'
					)
			)
		)
		.toBe(true);
	await expect(group.getByRole('radio', { name: 'Month' })).toBeChecked();
});

test('connected buttons preserve independent tab order and pressed state', async ({ page }) => {
	await visit(page, '/examples?example=ButtonGroup&preview=1');
	const group = page.getByRole('group', { name: 'Text alignment' });
	const left = group.getByRole('button', { name: 'Left' });
	const center = group.getByRole('button', { name: 'Center' });

	await expect(left).toHaveAttribute('aria-pressed', 'true');
	await left.focus();
	await page.keyboard.press('Tab');
	await expect(center).toBeFocused();
	await center.press('Space');
	await expect(left).toHaveAttribute('aria-pressed', 'false');
	await expect(center).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByText('Your next chapter starts here.')).toHaveCSS('text-align', 'center');
});

test('pressing a connected button animates the edge of its neighbor', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await visit(page, '/examples?example=ButtonGroup&preview=1');
	const group = page.getByRole('group', { name: 'Text alignment' });
	const left = group.getByRole('button', { name: 'Left' });
	const center = group.getByRole('button', { name: 'Center' });
	await group.evaluate((element) => {
		element.style.setProperty('--sl-duration', '1200ms');
	});

	const box = (await center.boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	try {
		await expect
			.poll(() =>
				left.evaluate((element) =>
					element
						.getAnimations()
						.some(
							(animation) =>
								'transitionProperty' in animation &&
								String(animation.transitionProperty).endsWith('radius')
						)
				)
			)
			.toBe(true);
	} finally {
		await page.mouse.up();
	}
});

test('the split button has separate actions and restores focus to its menu trigger', async ({
	page
}) => {
	await visit(page, '/examples?example=SplitButton&preview=1');
	const preview = page.getByTestId('preview');
	const primary = preview.getByRole('button', { name: 'Save draft' });
	const trigger = preview.getByRole('button', { name: 'Save options' });
	await primary.press('ArrowDown');
	await expect(trigger).toHaveAttribute('aria-expanded', 'false');
	await primary.press('Enter');
	await expect(preview.getByRole('status')).toHaveText('Draft saved');

	await trigger.press('ArrowDown');
	const pdf = page.getByRole('menuitem', { name: 'Save as PDF' });
	await expect(pdf).toBeFocused();
	await pdf.press('Escape');
	await expect(trigger).toBeFocused();
	await trigger.press('ArrowUp');
	const text = page.getByRole('menuitem', { name: 'Save as plain text' });
	await expect(text).toBeFocused();
	await text.press('Enter');
	await expect(trigger).toBeFocused();
	await expect(preview.getByRole('status')).toHaveText('Saved as plain text');
});

test('accordion headers support arrow navigation and coordinate accessible panels', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/examples?example=Accordion&preview=1');
	const group = page.getByRole('group', { name: 'Library information' });
	const hours = group.getByRole('button', { name: 'Library hours' });
	const directions = group.getByRole('button', { name: 'Getting here' });

	await expect(group.getByRole('region', { name: 'Library hours' })).toBeVisible();
	await hours.press('ArrowDown');
	await expect(directions).toBeFocused();
	await directions.press('Enter');
	await expect(group.getByRole('region', { name: 'Getting here' })).toBeVisible();
	await expect(group.getByRole('region', { name: 'Library hours' })).toHaveCount(0);
	await expect(hours).toHaveAttribute('aria-expanded', 'false');
	await directions.press('Space');
	await expect(directions).toHaveAttribute('aria-expanded', 'false');
	await expect(group.getByRole('region')).toHaveCount(0);
});

test('the stepper advances with panel focus and revisits completed steps on a narrow screen', async ({
	page
}) => {
	await page.setViewportSize({ width: 360, height: 760 });
	await visit(page, '/examples?example=Stepper&preview=1');
	const preview = page.getByTestId('preview');
	const steps = preview.getByRole('list', { name: 'Workshop setup' });
	const current = steps.locator('[aria-current="step"]');
	await expect(current).toContainText('Details');
	await expect(steps.getByRole('button', { name: 'Schedule' })).toHaveCount(0);
	const markers = steps.locator('.step-marker');
	expect((await markers.first().boundingBox())?.x).toBeCloseTo(
		(await markers.last().boundingBox())!.x
	);

	await preview.getByLabel('Workshop name').fill('Portrait lighting');
	await preview.getByRole('button', { name: 'Continue' }).click();
	await expect(current).toContainText('Schedule');
	await expect(preview.getByRole('group', { name: 'Schedule' })).toBeFocused();
	await preview.getByRole('button', { name: 'Continue' }).click();
	await expect(current).toContainText('Review');
	await expect(preview.getByText(/Portrait lighting/)).toBeVisible();
	await steps.getByRole('button', { name: /Details Completed/ }).click();
	await expect(current).toContainText('Details');
	await expect(preview.getByLabel('Workshop name')).toHaveValue('Portrait lighting');
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

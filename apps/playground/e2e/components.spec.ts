import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('overview lists categories and the sidebar navigates', async ({ page }) => {
	await visit(page, '/');
	await expect(page.getByRole('heading', { name: 'Starlight', level: 1 })).toBeVisible();

	// each category page renders its section
	const sections: Record<string, string> = {
		'/forms': 'section-buttons',
		'/data': 'section-list',
		'/feedback': 'section-progress',
		'/layout': 'section-containers',
		'/overlays': 'section-dialogs'
	};
	for (const [path, testid] of Object.entries(sections)) {
		await visit(page, path);
		await expect(page.getByTestId(testid)).toBeVisible();
	}
});

test('button click updates result', async ({ page }) => {
	await visit(page, '/forms');

	await page.getByRole('button', { name: 'Secondary' }).click();
	await expect(page.getByTestId('dialog-result')).toHaveText('secondary');
	await page.getByRole('button', { name: 'Custom child' }).click();
	await expect(page.getByTestId('dialog-result')).toHaveText('clicked');
});

test('keyboard navigation keeps focus on the active tab and skips disabled tabs', async ({
	page
}) => {
	await visit(page, '/layout');

	const toggle = page.getByRole('button', { name: 'Starlight', exact: true });
	await toggle.press('Enter');
	await expect(toggle).toHaveAttribute('aria-expanded', 'true');
	await toggle.press('Space');
	await expect(toggle).toHaveAttribute('aria-expanded', 'false');

	const overview = page.getByRole('tab', { name: 'Overview' });
	const details = page.getByRole('tab', { name: 'Details' });
	await overview.press('ArrowRight');
	await expect(details).toBeFocused();
	await expect(details).toHaveAttribute('aria-selected', 'true');
	await details.press('ArrowRight');
	await expect(overview).toBeFocused();
});

test('reduced motion stops decorative loops and still lets dialogs close', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/feedback');
	await expect(page.getByRole('status', { name: 'Loading' })).toBeVisible();
	await page.getByTestId('section-skeleton').scrollIntoViewIfNeeded();
	await expect(page.locator('.sl-skeleton').first()).toBeVisible();
	expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);

	await page.getByRole('link', { name: 'Overlays', exact: true }).click();
	await page.getByRole('button', { name: 'Prompt', exact: true }).click();
	await page.getByRole('button', { name: 'Cancel', exact: true }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByTestId('dialog-result')).toHaveText('prompt cancelled');
});

test('label and value stay inside one field with custom sizing', async ({ page }) => {
	await visit(page, '/forms');

	const section = page.getByTestId('section-inputs');
	await section.evaluate((element) => {
		element.style.setProperty('--input-vertical-spacing', '18px');
		element.style.setProperty('--input-label-font-size', '24px');
	});

	const name = page.getByLabel('Name', { exact: true });
	const field = section.locator('.sl-control').filter({ has: name });
	const label = field.getByText('Name', { exact: true });
	const gap = () =>
		label.evaluate((element) => {
			const input = element.closest('label')!.control!;
			return input.getBoundingClientRect().top - element.getBoundingClientRect().bottom;
		});

	await expect(label).toHaveCSS('font-size', '24px');
	await expect(field.locator('label')).toHaveCSS('padding-top', '18px');
	const initial = await gap();
	expect(initial).toBeGreaterThan(0);
	await label.click();
	await expect(name).toBeFocused();
	expect(await gap()).toBeCloseTo(initial);
	await name.fill('Zaphod');
	await expect(page.getByTestId('name-value')).toHaveText('Zaphod');
	expect(await gap()).toBeCloseTo(initial);
});

test('number controls work with an empty value, keyboard and minimum', async ({ page }) => {
	await visit(page, '/forms');

	const age = page.getByRole('spinbutton', { name: 'Age' });
	const control = page.locator('.sl-control').filter({ has: age });
	await age.clear();
	await control.getByRole('button', { name: 'Increase value' }).click();
	await expect(age).toHaveValue('1');
	const decrease = control.getByRole('button', { name: 'Decrease value' });
	await decrease.press('Enter');
	await expect(age).toHaveValue('0');
	await decrease.click();
	await expect(age).toHaveValue('0');
});

test('input validation exposes the error to assistive technology and clears it', async ({
	page
}) => {
	await visit(page, '/forms');

	const section = page.getByTestId('section-inputs');
	const email = section.getByLabel('Email', { exact: true });
	const error = section.getByText('Invalid email', { exact: true });
	await expect(email).not.toHaveAttribute('aria-invalid', 'true');

	await email.fill('invalid');
	await expect(email).toHaveAttribute('aria-invalid', 'true');
	await expect(email).toHaveAccessibleDescription(/Invalid email/);
	await expect(error).toBeVisible();

	await email.fill('name@example.com');
	await expect(email).not.toHaveAttribute('aria-invalid', 'true');
	await expect(email).toHaveAccessibleDescription('Used for account updates');
	await expect(error).toBeHidden();
});

test('select opens without adding scrollbars', async ({ page }) => {
	await visit(page, '/forms');

	const noHScroll = () =>
		page.evaluate(
			() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
		);
	expect(await noHScroll()).toBe(true);

	await page.getByTestId('section-inputs').getByRole('button', { name: /Fruit/ }).click();
	await expect(page.getByRole('menuitem', { name: 'Banana' })).toBeVisible();
	expect(await noHScroll()).toBe(true);

	await page.getByRole('menuitem', { name: 'Banana' }).click();
	await expect(page.getByTestId('fruit-value')).toHaveText('banana');
	await expect(page.getByRole('button', { name: 'Fruit Banana' })).toBeVisible();
});

test('list adds, searches and removes items', async ({ page }) => {
	await visit(page, '/data');
	const section = page.getByTestId('section-list');
	await expect(page.getByTestId('todo-count')).toHaveText('3');

	await section.getByLabel('New item').fill('Buy milk');
	await section.getByRole('button', { name: 'Add' }).click();
	await expect(page.getByTestId('todo-count')).toHaveText('4');

	await section.getByLabel('Search list').fill('milk');
	await expect(section.getByRole('listitem')).toHaveCount(1);
	await section.getByLabel('Search list').fill('');

	await section.getByRole('button', { name: 'Remove item' }).first().click();
	await expect(page.getByTestId('todo-count')).toHaveText('3');
});

test('data grid sorts and selects', async ({ page }) => {
	await visit(page, '/data');
	const section = page.getByTestId('section-grid');

	await section.getByLabel('Filter').fill('Ada');
	await expect(section.getByRole('row')).toHaveCount(2); // header + 1
	await section.getByLabel('Filter').fill('');

	await section.getByRole('columnheader').first().getByRole('checkbox').check({ force: true });
	await expect(section.getByRole('status')).toHaveText('4 selected');

	await section.getByRole('columnheader', { name: 'Name' }).click();
	await expect(section.getByRole('gridcell').nth(1)).toContainText('Ada');
});

test('theme switcher updates the root class', async ({ page }) => {
	await visit(page, '/');
	await page.getByTestId('theme-switch').getByRole('button', { name: 'candy' }).click();
	await expect(page.locator('html')).toHaveClass('candy');
	await page
		.getByTestId('theme-switch')
		.getByRole('button', { name: 'black', exact: true })
		.click();
	await expect(page.locator('html')).toHaveClass('black');
});

test('dialogs open and resolve', async ({ page }) => {
	await visit(page, '/overlays');
	await page.getByRole('button', { name: 'Alert', exact: true }).click();
	await page.getByRole('button', { name: 'Close', exact: true }).click();
	await expect(page.getByTestId('dialog-result')).toHaveText('alert closed');
});

test('menu opens, selects an item, and closes on outside click', async ({ page }) => {
	await visit(page, '/forms');

	const section = page.getByTestId('section-buttons');

	await section.getByRole('button', { name: /Actions/ }).click();
	await expect(page.getByRole('menuitem', { name: 'Archive' })).toBeVisible();

	// selecting an item reports its value and closes the menu
	await page.getByRole('menuitem', { name: 'Archive' }).click();
	await expect(page.getByTestId('menu-result')).toHaveText('archive');
	await expect(page.getByRole('menuitem', { name: 'Archive' })).toBeHidden();

	// reopen, then click outside to dismiss
	await section.getByRole('button', { name: /Actions/ }).click();
	await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeVisible();
	await page.getByRole('heading', { name: 'Forms', level: 1 }).click();
	await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeHidden();
});

test('file input reflects selected files', async ({ page }) => {
	await visit(page, '/forms');

	const section = page.getByTestId('section-file');

	await expect(page.getByTestId('file-value')).toHaveText('');
	await section.locator('input[type="file"]').setInputFiles([
		{ name: 'report.pdf', mimeType: 'application/pdf', buffer: Buffer.from('a') },
		{ name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from('b') }
	]);
	await expect(page.getByTestId('file-value')).toHaveText('report.pdf, photo.png');
});

import { expect, test } from '@playwright/test';
import { visit } from './visit';

const example = (name: string) => '/examples?preview=1&example=' + name;

test('the application layout keeps selection and queue when it reflows', async ({ page }) => {
	await visit(page, example('ApplicationLayout'));
	const canvas = page.getByTestId('preview');
	const divider = canvas.getByRole('separator', { name: 'Resize target list' });
	await expect(divider).toBeVisible();
	await divider.press('ArrowRight');
	await expect(divider).toHaveAttribute('aria-valuenow', '36');
	await canvas.getByRole('treeitem', { name: 'Orion' }).click();
	await expect(canvas.getByRole('heading', { name: 'Orion' })).toBeVisible();
	await canvas.getByRole('button', { name: 'Add to queue' }).click();
	await expect(canvas.getByRole('status')).toHaveText('1 queued');
	await page.setViewportSize({ width: 320, height: 640 });
	await expect(divider).toBeHidden();
	await canvas.getByRole('button', { name: 'Remove from queue' }).click();
	await expect(canvas.getByRole('status')).toHaveText('0 queued');
});

test('reservation validates, confirms the submitted time and resets', async ({ page }) => {
	await visit(page, example('ReservationForm'));
	const form = page.getByRole('form', { name: 'Reserve a telescope' });
	const observer = form.getByRole('textbox', { name: 'Observer' });
	const fields = form.locator('.sl-control');
	await expect(fields).toHaveCount(2);
	for (const density of ['comfortable', 'compact']) {
		await form.evaluate((node, value) => (node.dataset.slDensity = value), density);
		const heights = await fields.evaluateAll((nodes) =>
			nodes.map((node) => node.getBoundingClientRect().height)
		);
		expect(Math.abs(heights[0] - heights[1])).toBeLessThanOrEqual(1);
	}
	const submit = form.getByRole('button', { name: 'Reserve', exact: true });
	await submit.click();
	await expect(observer).toBeFocused();
	await observer.fill('Morgan');
	await submit.click();
	await expect(form.getByRole('alert')).toContainText('Morgan · 2026-12-18 19:00');
	await form.getByRole('button', { name: 'Reset' }).click();
	await expect(form.getByRole('alert')).toHaveCount(0);
	await expect(observer).toHaveValue('');
});

test('an import can be cancelled, retried and dismissed', async ({ page }) => {
	await page.clock.install();
	await visit(page, example('FeedbackStates'));
	const canvas = page.getByTestId('preview');
	const start = canvas.getByRole('button', { name: 'Import archive' });
	await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 500));
	await start.click();
	await canvas.getByRole('button', { name: 'Cancel' }).click();
	await page.clock.fastForward(1100);
	await expect(start).toBeVisible();
	await start.click();
	await page.clock.fastForward(1100);
	await expect(canvas.getByRole('alert')).toContainText('Archive unavailable');
	await canvas.getByRole('button', { name: 'Retry import' }).click();
	await page.clock.fastForward(1100);
	await expect(canvas.getByRole('alert')).toContainText('Three observations imported');
	await canvas.getByRole('button', { name: 'Dismiss' }).click();
	await expect(start).toBeVisible();
});

test('a silent autofill updates form state and submission', async ({ page }) => {
	await visit(page, example('Form'));
	const address = page.getByRole('textbox', { name: 'Workspace address' });
	const message = page.getByLabel('Workspace result');
	await expect(message).toHaveText('No unsaved changes');
	await address.evaluate((input: HTMLInputElement) => {
		input.value = 'refilled';
		input.dispatchEvent(
			new AnimationEvent('animationstart', { animationName: 'sl-autofill', bubbles: true })
		);
	});
	await expect(message).toHaveText('Unsaved changes');
	await page.getByRole('button', { name: 'Save draft' }).click();
	await expect(message).toHaveText('Draft saved for refilled.example.com');
});

test('forms, grouped controls and recipes fit at double zoom', async ({ page }) => {
	await page.setViewportSize({ width: 720, height: 920 });
	for (const name of [
		'ApplicationLayout',
		'Dashboard',
		'ReservationForm',
		'FeedbackStates',
		'Form',
		'DateTimePicker',
		'SplitButton',
		'SegmentedControl',
		'NativeInputs',
		'AccountSettings',
		'ButtonGroup',
		'Combobox',
		'AsyncSelect',
		'DateRangePicker',
		'Booking',
		'PinInput',
		'TagInput',
		'DateTimeZone',
		'Calendar',
		'FormField',
		'NumberInput'
	]) {
		await visit(page, example(name));
		const canvas = page.getByTestId('preview');
		await expect(canvas).toBeVisible();
		const clipped = await canvas.evaluate(async (root) => {
			document.documentElement.style.zoom = '2';
			await document.fonts.ready;
			const nodes = [
				root,
				...root.querySelectorAll('button,.sl-control,.sl-field,form,.button-content')
			];
			return nodes
				.filter((node) => node.clientWidth && node.scrollWidth > node.clientWidth + 2)
				.map((node) => node.className);
		});
		expect(clipped, name).toEqual([]);
	}
});

import { expect, test } from '@playwright/test';
import { visit } from './visit';

const preview = (name: string) => `/examples?example=${name}&preview=1`;

test('Form validates native constraints and matching fields, then focuses server errors', async ({
	page
}) => {
	await page.setViewportSize({ width: 320, height: 600 });
	await visit(page, preview('Form'));
	const address = page.getByRole('textbox', { name: 'Workspace address' });
	const email = page.getByRole('textbox', { name: 'Email address', exact: true });
	const confirmation = page.getByRole('textbox', { name: 'Confirm email address' });
	const submit = page.getByRole('button', { name: 'Create workspace' });
	const result = page.getByLabel('Workspace result');

	await expect(address).not.toHaveAttribute('aria-invalid', 'true');
	await submit.click();
	await expect(address).toBeFocused();
	await expect(address).toBeInViewport();
	await expect(address).toHaveAttribute('aria-invalid', 'true');

	await address.fill('northstar');
	await expect(address).toHaveValue('northstar');
	await email.fill('blocked@example.com');
	await confirmation.fill('other@example.com');
	await confirmation.press('Enter');
	await expect(confirmation).toBeFocused();
	await expect(confirmation).toHaveAccessibleDescription('Email addresses must match.');

	await confirmation.fill('blocked@example.com');
	await submit.click();
	await expect(submit).toBeDisabled();
	await expect(email).toBeFocused();
	await expect(email).toHaveAccessibleDescription('This email cannot create a workspace.');

	await email.fill('hello@example.com');
	await confirmation.fill('hello@example.com');
	await confirmation.press('Enter');
	await expect(result).toHaveText('Created northstar.example.com');
	await page.getByRole('button', { name: 'Reset' }).click();
	await expect(address).toHaveValue('');
	await expect(email).toHaveValue('');
	await expect(confirmation).not.toHaveAttribute('aria-invalid', 'true');
	await expect(result).toHaveText('No unsaved changes');
});

test('Form cancels an older availability check after the field is edited', async ({ page }) => {
	await visit(page, preview('Form'));
	const address = page.getByRole('textbox', { name: 'Workspace address' });
	const pending = page.getByText('Checking availability…');
	const taken = page.getByText('This workspace address is taken.');

	await page.clock.install();
	await address.fill('starlight');
	await address.press('Tab');
	await expect(pending).toBeVisible();
	await page.clock.runFor(250);
	await address.fill('northstar');
	await page.clock.runFor(230);
	await expect(pending).toBeVisible();
	await expect(taken).toHaveCount(0);
	await page.clock.runFor(400);
	await expect(pending).toHaveCount(0);
	await expect(address).not.toHaveAttribute('aria-invalid', 'true');

	await address.fill('starlight');
	await expect(pending).toBeVisible();
	await page.clock.runFor(600);
	await expect(taken).toBeVisible();
	await expect(address).toHaveAttribute('aria-invalid', 'true');
});

test('Form captures the draft button and honors formnovalidate while it is disabled', async ({
	page
}) => {
	await visit(page, preview('Form'));
	await page.clock.install();
	const draft = page.getByRole('button', { name: 'Save draft' });
	const submit = page.getByRole('button', { name: 'Create workspace' });
	const result = page.getByLabel('Workspace result');
	await page.getByRole('textbox', { name: 'Workspace address' }).fill('northstar');

	await draft.click();
	await expect(draft).toBeDisabled();
	await expect(submit).toBeDisabled();
	await page.clock.runFor(500);
	await expect(result).toHaveText('Draft saved for northstar.example.com');
	await expect(draft).toBeEnabled();
});

test('Form resumes native submission with the named button and its action override', async ({
	page
}) => {
	await visit(page, preview('Form'));
	await page.clock.install();
	await page.getByText('Native submission', { exact: true }).click();
	const form = page.getByRole('form', { name: 'Open an example' });
	await form.evaluate((element) => element.setAttribute('action', '/forms'));
	await form.getByRole('textbox', { name: 'Example name' }).fill('FormField');
	const submit = form.getByRole('button', { name: 'Open preview' });

	await submit.click();
	await expect(submit).toBeDisabled();
	await page.clock.runFor(500);
	await expect(page).toHaveURL(/\/examples\?example=FormField&preview=1$/);
});

test('Form reads the form once when revalidating an edited field', async ({ page }) => {
	await visit(page, preview('Form'));
	const form = page.getByRole('form', { name: 'Create workspace' });
	const email = form.getByRole('textbox', { name: 'Email address', exact: true });
	await email.focus();
	await email.blur();
	await expect(email).toHaveAttribute('aria-invalid', 'true');
	await form.evaluate((node) => {
		let snapshots = 0;
		node.addEventListener('formdata', () => {
			node.dataset.snapshots = String(++snapshots);
		});
	});
	await email.fill('hello@example.com');
	await expect(email).not.toHaveAttribute('aria-invalid', 'true');
	await expect(form).toHaveAttribute('data-snapshots', '1');
});

test('Form cancels submission when a field changes during validation', async ({ page }) => {
	await visit(page, preview('Form'));
	await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') });
	await page.clock.pauseAt(new Date('2026-01-01T12:01:00Z'));
	const address = page.getByRole('textbox', { name: 'Workspace address' });
	const submit = page.getByRole('button', { name: 'Create workspace' });
	const result = page.getByLabel('Workspace result');
	await address.fill('northstar');
	await page.getByRole('textbox', { name: 'Email address', exact: true }).fill('hello@example.com');
	await page.getByRole('textbox', { name: 'Confirm email address' }).fill('hello@example.com');

	await submit.click();
	await expect(page.getByText('Checking availability…')).toBeVisible();
	await address.fill('brightstar');
	await page.clock.runFor(1000);
	await expect(submit).toBeEnabled();
	await expect(result).toHaveText('Unsaved changes');
	await submit.click();
	await page.clock.runFor(1000);
	await expect(result).toHaveText('Created brightstar.example.com');
});

test('Form dismisses an error for a field edited during submission and aborts on reset', async ({
	page
}) => {
	await visit(page, preview('Form'));
	await page.clock.install();
	const address = page.getByRole('textbox', { name: 'Workspace address' });
	const email = page.getByRole('textbox', { name: 'Email address', exact: true });
	const confirmation = page.getByRole('textbox', { name: 'Confirm email address' });
	const submit = page.getByRole('button', { name: 'Create workspace' });
	const result = page.getByLabel('Workspace result');
	await address.fill('northstar');
	await email.fill('blocked@example.com');
	await confirmation.fill('blocked@example.com');

	await submit.click();
	await page.clock.runFor(310);
	await expect(page.getByText('Checking availability…')).toHaveCount(0);
	await expect(submit).toBeDisabled();
	await email.fill('hello@example.com');
	await confirmation.fill('hello@example.com');
	await page.clock.runFor(500);
	await expect(email).not.toHaveAttribute('aria-invalid', 'true');
	await expect(page.getByText('This email cannot create a workspace.')).toHaveCount(0);

	const draft = page.getByRole('button', { name: 'Save draft' });
	await draft.click();
	await expect(draft).toBeDisabled();
	await page.getByRole('button', { name: 'Reset' }).click();
	await page.clock.runFor(500);
	await expect(draft).toBeEnabled();
	await expect(address).toHaveValue('');
	await expect(email).toHaveValue('');
	await expect(result).toHaveText('No unsaved changes');
});

test('FormField validates and submits an RTL control group with repeated values', async ({
	page
}) => {
	await visit(page, preview('FormField'));
	const form = page.getByRole('form', { name: 'Reminder preferences' });
	await form.evaluate((element) => {
		element.dir = 'rtl';
	});
	const leadDays = page.getByRole('spinbutton', { name: 'Days in advance' });
	const email = page.getByRole('checkbox', { name: 'Email' });
	const text = page.getByRole('checkbox', { name: 'Text message' });
	const result = page.getByLabel('Reminder result');
	const save = page.getByRole('button', { name: 'Save reminders' });
	const group = page.getByRole('group', { name: 'Reminder channels' });

	await save.click();
	await expect(email).toBeFocused();
	await expect(group).toHaveAccessibleDescription(
		'Choose one or both. Choose at least one reminder channel.'
	);
	await email.press('Space');
	await text.press('Space');
	await leadDays.press('ArrowUp');
	await expect(result).toHaveText('Unsaved changes');
	await save.click();
	await expect(result).toHaveText('3 days before · email and text message');
	await page.getByRole('button', { name: 'Reset' }).click();
	await expect(email).not.toBeChecked();
	await expect(text).not.toBeChecked();
	await expect(leadDays).toHaveValue('2');
	await expect(result).toHaveText('No unsaved changes');
});

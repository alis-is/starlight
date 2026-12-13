import { visit } from './visit';
import { expect, test } from '@playwright/test';

const preview = (name: string) => `/examples?example=${name}&preview=1`;

test('number input formats currency, edits by step and submits a canonical value', async ({
	page
}) => {
	await visit(page, preview('NumberInput'));
	const amount = page.getByRole('spinbutton', { name: 'Daily budget' });
	const save = page.getByRole('button', { name: 'Save budget' });
	const expected = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
	await expect(amount).toHaveValue(expected.format(1234.5));

	await amount.fill('25,50');
	await expect(amount).toHaveValue('25,50');
	await amount.press('ArrowUp');
	await expect(amount).toHaveValue('25,75');
	await page.getByRole('button', { name: 'Increase value' }).click();
	await expect(amount).toBeFocused();
	await expect(amount).toHaveValue('26');
	await save.focus();
	await save.click();
	await expect(amount).toHaveValue(expected.format(26));
	await expect(page.getByLabel('Budget result')).toHaveText('Saved 26');

	await amount.fill('6000');
	await save.click();
	await expect(amount).toHaveAttribute('aria-invalid', 'true');
	await expect(page.getByLabel('Budget result')).toHaveText('Saved 26');
	await page.getByRole('button', { name: 'Reset budget' }).click();
	await expect(amount).toHaveValue(expected.format(250));
	await expect(amount).toHaveAttribute('aria-invalid', 'false');
});

test('number input leaves IME text editable until commit and accepts change-only replacements', async ({
	page
}) => {
	await visit(page, preview('NumberInput'));
	const amount = page.getByRole('spinbutton', { name: 'Daily budget' });
	const save = page.getByRole('button', { name: 'Save budget' });

	await amount.focus();
	const arrowHandled = await amount.evaluate((input: HTMLInputElement) => {
		input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
		input.value = '２５，５０';
		input.dispatchEvent(
			new InputEvent('input', {
				bubbles: true,
				inputType: 'insertCompositionText',
				isComposing: true
			})
		);
		return !input.dispatchEvent(
			new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowUp' })
		);
	});
	expect(arrowHandled).toBe(false);
	await expect(amount).toHaveValue('２５，５０');
	await expect(amount).toHaveAttribute('aria-valuenow', '1234.5');
	await amount.evaluate((input) =>
		input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
	);
	await expect(amount).toHaveAttribute('aria-valuenow', '25.5');
	await save.click();
	await expect(page.getByLabel('Budget result')).toHaveText('Saved 25.5');

	await amount.evaluate((input: HTMLInputElement) => {
		input.value = '32,25';
		input.dispatchEvent(new Event('change', { bubbles: true }));
	});
	await expect(amount).toHaveAttribute('aria-valuenow', '32.25');
	await save.click();
	await expect(page.getByLabel('Budget result')).toHaveText('Saved 32.25');
});

test('number input combines its local validation with surrounding form help', async ({ page }) => {
	await visit(page, preview('FormField'));
	const number = page.getByRole('spinbutton', { name: 'Days in advance' });
	await number.fill('8');
	await expect(number).toHaveAttribute('aria-invalid', 'true');
	await expect(number).toHaveAccessibleDescription(
		'Send reminders one to seven days before your appointment. Enter a value within the allowed range.'
	);
	await number.fill('2');
	await expect(number).toHaveAttribute('aria-invalid', 'false');
	await expect(number).toHaveAccessibleDescription(
		'Send reminders one to seven days before your appointment.'
	);
});

test('pin input supports native OTP autofill, keyboard editing, paste, and validation', async ({
	page
}) => {
	await visit(page, preview('PinInput'));
	const pin = page.getByRole('textbox', { name: 'Verification code' });
	const submit = page.getByRole('button', { name: 'Verify code' });
	await expect(pin).toHaveAttribute('autocomplete', 'one-time-code');
	await pin.pressSequentially('12');
	await submit.click();
	await expect(page.getByText('Enter the complete code.')).toBeVisible();
	await expect(page.getByLabel('Verification result')).toHaveCount(0);

	await pin.evaluate((element) => {
		const clipboardData = new DataTransfer();
		clipboardData.setData('text', '07 6-321');
		// Firefox discards synthetic clipboard data in the ClipboardEvent constructor.
		const paste = new Event('paste', { bubbles: true, cancelable: true });
		Object.defineProperty(paste, 'clipboardData', { value: clipboardData });
		element.dispatchEvent(paste);
	});
	await expect(pin).toHaveValue('076321');
	await pin.press('Home');
	await pin.press('ArrowRight');
	await pin.press('5');
	await expect(pin).toHaveValue('056321');
	await pin.press('End');
	await pin.press('Backspace');
	await expect(pin).toHaveValue('05632');
	await pin.press('8');
	await submit.click();
	await expect(page.getByLabel('Verification result')).toHaveText('Submitted 056328');
	await page.getByRole('button', { name: 'Reset code' }).click();
	await expect(pin).toHaveValue('');
	await expect(pin).toHaveAttribute('aria-invalid', 'false');
});

test('pin input shows native composition text and mirrors complete replacement codes', async ({
	page
}) => {
	await visit(page, preview('PinInput'));
	const pin = page.getByRole('textbox', { name: 'Verification code' });
	const cells = page.locator('.pin-cells');
	await pin.fill('12');
	const insertionAllowed = await pin.evaluate((input: HTMLInputElement) => {
		input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
		const allowed = input.dispatchEvent(
			new InputEvent('beforeinput', {
				bubbles: true,
				cancelable: true,
				inputType: 'insertText',
				data: 'ろく'
			})
		);
		input.value = '０７ ６-３２１';
		input.dispatchEvent(
			new InputEvent('input', {
				bubbles: true,
				inputType: 'insertCompositionText',
				isComposing: true
			})
		);
		return allowed;
	});
	expect(insertionAllowed).toBe(true);
	await expect(pin).toHaveValue('０７ ６-３２１');
	await expect(cells).toBeHidden();
	await pin.evaluate((input) =>
		input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
	);
	await expect(pin).toHaveValue('076321');
	await expect(cells).toBeVisible();
	await expect(cells).toHaveText('076321');

	await pin.evaluate((input: HTMLInputElement) => {
		input.value = '004829';
		input.dispatchEvent(
			new InputEvent('input', { bubbles: true, inputType: 'insertReplacementText' })
		);
	});
	await expect(cells).toHaveText('004829');
	await page.getByRole('button', { name: 'Verify code' }).click();
	await expect(page.getByLabel('Verification result')).toHaveText('Submitted 004829');
});

test('range slider keeps handles ordered with the keyboard and pointer and resets to defaults', async ({
	page
}) => {
	await visit(page, preview('RangeSlider'));
	const nearest = page.getByRole('slider', { name: 'Nearest distance' });
	const farthest = page.getByRole('slider', { name: 'Farthest distance' });
	await expect(nearest).toHaveValue('20');
	await expect(farthest).toHaveValue('70');
	await nearest.press('End');
	await expect(nearest).toHaveValue('70');
	await expect(farthest).toHaveAttribute('aria-valuemin', '70');
	await farthest.press('Home');
	await expect(farthest).toHaveValue('70');
	await nearest.press('ArrowLeft');
	await expect(nearest).toHaveValue('65');

	const bounds = (await nearest.boundingBox())!;
	await page.mouse.click(bounds.x + bounds.width * 0.92, bounds.y + bounds.height * 0.5);
	const high = Number(await farthest.inputValue());
	expect(high).toBeGreaterThan(70);
	await page.getByRole('button', { name: 'Apply range' }).click();
	await expect(page.getByLabel('Delivery result')).toHaveText(`Searching 65 to ${high} km`);
	await page.getByRole('button', { name: 'Reset range' }).click();
	await expect(nearest).toHaveValue('25');
	await expect(farthest).toHaveValue('75');
});

test('Input exposes native contact and date types while retaining form behavior', async ({
	page
}) => {
	await visit(page, preview('NativeInputs'));
	for (const [label, type] of [
		['Contact email', 'email'],
		['Website', 'url'],
		['Phone', 'tel'],
		['Search query', 'search'],
		['Date', 'date'],
		['Time', 'time'],
		['Month', 'month'],
		['Week', 'week'],
		['Local date and time', 'datetime-local']
	]) {
		await expect(page.getByLabel(label, { exact: true })).toHaveAttribute('type', type);
	}
	const email = page.getByLabel('Contact email');
	const date = page.getByLabel('Date', { exact: true });
	const save = page.getByRole('button', { name: 'Save details' });
	await email.fill('invalid');
	await save.click();
	await expect(page.getByLabel('Saved details')).toHaveCount(0);
	await email.fill('vis@example.com');
	await date.fill('2026-04-03');
	await save.click();
	await expect(page.getByLabel('Saved details')).toHaveText('vis@example.com · 2026-04-03');
	await page.getByRole('button', { name: 'Reset details' }).click();
	await expect(email).toHaveValue('');
	await expect(date).toHaveValue('');
});

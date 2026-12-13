import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('native form submission and reset stay in sync with bound controls', async ({ page }) => {
	await visit(page, '/forms#native');

	const demo = page.getByTestId('section-native');
	const form = demo.getByRole('form', { name: 'Observing preferences' });
	const target = form.getByLabel('Observing target');
	const notes = form.getByLabel('Observing notes');
	const brightness = form.getByRole('slider', { name: 'Chart brightness' });
	const weekly = form.getByRole('checkbox', { name: 'Weekly reports' });
	const alerts = form.getByRole('checkbox', { name: 'Weather alerts' });
	const personal = demo.getByRole('radio', { name: 'Personal plan' });
	const printed = form.getByRole('radio', { name: 'Printed copy' });
	const zone = demo.getByLabel('Time zone');
	const file = form.locator('input[type=file]');
	const values = demo.getByTestId('native-form-values');
	const submission = demo.getByTestId('native-form-submission');
	const submit = demo.getByRole('button', { name: 'Submit preferences' });
	const reset = demo.getByRole('button', { name: 'Reset preferences' });

	await expect(target).toHaveValue('Vega');
	await expect(demo.getByRole('radio', { name: 'Team plan' })).toBeChecked();
	await expect(alerts).not.toBeChecked();
	await target.clear();
	await submit.click();
	await expect(target).toBeFocused();
	await expect(submission).toHaveCount(0);

	await target.fill('Sirius');
	await notes.fill('Look south');
	await brightness.press('End');
	await printed.check();
	await zone.fill('CET');
	await file.setInputFiles({
		name: 'observations.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from('Log')
	});

	await expect(values).toContainText(
		'Sirius, Look south, 100, team, print, weekly, no alerts, 1 file'
	);
	await submit.click();
	await expect(submission).toHaveText(
		'target = Sirius notes = Look south brightness = 100 delivery = print weekly = summary log = observations.txt zone = CET plan = team'
	);

	await form.evaluate((node) =>
		node.addEventListener('reset', (event) => event.preventDefault(), { once: true })
	);
	await reset.click();
	await expect(target).toHaveValue('Sirius');
	await expect(printed).toBeChecked();
	await expect(file).toHaveValue(/observations\.txt$/);

	await reset.click();
	await expect(target).toHaveValue('Orion');
	await expect(notes).toHaveValue('Clear skies');
	await expect(brightness).toHaveValue('30');
	await expect(personal).toBeChecked();
	await expect(printed).not.toBeChecked();
	await expect(weekly).not.toBeChecked();
	await expect(alerts).toBeChecked();
	await expect(zone).toHaveValue('UTC');
	await expect(file).toHaveValue('');
	await expect(values).toContainText(
		'Orion, Clear skies, 30, personal, no delivery, no weekly reports, alerts, 0 files'
	);

	await submit.click();
	await expect(submission).toHaveText(
		'target = Orion notes = Clear skies brightness = 30 alerts = on log = zone = UTC plan = personal'
	);
});

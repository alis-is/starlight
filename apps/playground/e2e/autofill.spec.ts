import { expect, test } from '@playwright/test';
import { visit } from './visit';

// The full Chromium build exposes its native address manager through CDP.
// The smaller headless shell does not implement the Autofill domain.
test.use({ channel: 'chromium', viewport: { width: 375, height: 720 }, hasTouch: true });

test.skip(({ browserName }) => browserName !== 'chromium', 'Chrome DevTools Protocol');

test('a native autofill suggestion updates contact fields and survives submission', async ({
	page
}) => {
	await visit(page, '/examples?preview=1&example=NativeInputs');
	const email = page.getByLabel('Contact email');
	const phone = page.getByLabel('Phone');
	const client = await page.context().newCDPSession(page);
	await client.send('Autofill.enable');
	await email.tap();
	const { root } = await client.send('DOM.getDocument');
	const { nodeId } = await client.send('DOM.querySelector', {
		nodeId: root.nodeId,
		selector: 'input[autocomplete=email]'
	});
	const { node } = await client.send('DOM.describeNode', { nodeId });
	await client.send('Autofill.trigger', {
		fieldId: node.backendNodeId,
		address: {
			fields: [
				{ name: 'NAME_FULL', value: 'Example Observer' },
				{ name: 'EMAIL_ADDRESS', value: 'example@example.org' },
				{ name: 'PHONE_HOME_WHOLE_NUMBER', value: '+14155550187' },
				{ name: 'ADDRESS_HOME_COUNTRY', value: 'US' }
			]
		}
	});
	await expect(email).toHaveValue('example@example.org');
	await expect(phone).toHaveValue(/4155550187$/);
	expect(await email.evaluate((node) => node.matches(':autofill'))).toBe(true);
	// The browser's suggested-value paint must respect the local field theme.
	await page.evaluate(() =>
		document.documentElement.style.setProperty('--autofill-surface', '#173254')
	);
	await expect(email).toHaveCSS('box-shadow', /rgb\(23, 50, 84\).*inset/);
	await page.getByRole('button', { name: 'Save details' }).tap();
	const result = page.getByLabel('Saved details');
	await expect(result).toContainText('example@example.org');
	await expect(result).toContainText(await phone.inputValue());
	await page.getByRole('button', { name: 'Reset details' }).tap();
	await expect(email).toHaveValue('');
	await expect(phone).toHaveValue('');
});

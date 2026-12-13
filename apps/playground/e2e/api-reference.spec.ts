import { watchChunks } from './chunks';
import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('DataGrid API exposes required props, bindings and descriptions through keyboard filters', async ({
	page
}) => {
	await visit(page, '/examples?example=DataGrid');
	const api = page.getByRole('region', { name: 'API reference' });
	const props = api.getByRole('table', { name: 'DataGrid props' });
	const data = props
		.getByRole('row')
		.filter({ has: page.getByRole('rowheader', { name: 'data Required' }) });
	const selected = props
		.getByRole('row')
		.filter({ has: page.getByRole('rowheader', { name: 'selected bind:selected' }) });

	await expect(api.getByText('DataGrid<T>', { exact: true })).toBeVisible();
	await expect(data.getByRole('cell', { name: 'T[]', exact: true })).toBeVisible();
	await expect(selected.getByRole('cell', { name: '[]', exact: true })).toBeVisible();
	const required = api.getByRole('button', { name: 'Required', exact: true });
	await required.press('Enter');
	await expect(required).toBeFocused();
	await expect(required).toHaveAttribute('aria-pressed', 'true');
	await expect(data).toBeVisible();
	await expect(selected).toHaveCount(0);

	await api.getByRole('button', { name: 'All', exact: true }).press('Space');
	const search = api.getByRole('searchbox', { name: 'Filter API' });
	await search.fill('bound set');
	await expect(selected).toBeVisible();
	await expect(data).toHaveCount(0);
	await search.fill('nonexistentAPI');
	await expect(api.getByRole('status')).toHaveText('No matching API entries.');
	await search.press('Escape');
	await expect(search).toHaveValue('');
	await expect(search).toBeFocused();
	await expect(data).toBeVisible();

	await search.fill('filterFn');
	await page.getByRole('tab', { name: 'List', exact: true }).press('Enter');
	await expect(api.getByRole('table', { name: 'List props' })).toBeVisible();
	await expect(search).toHaveValue('');
	await expect(props).toHaveCount(0);
});

test('example aliases share component docs and dialogs show instance method types', async ({
	page
}) => {
	await visit(page, '/examples?example=MultiSelect');
	const api = page.getByRole('region', { name: 'API reference' });
	const selectProps = api.getByRole('table', { name: 'Select props' });
	await expect(
		api.getByText("import { Select } from '@alis-is/starlight';", { exact: true })
	).toBeVisible();
	await expect(
		selectProps.getByRole('rowheader', { name: 'values bind:values', exact: true })
	).toBeVisible();
	await expect(selectProps.getByText('Deprecated. Use onselect.', { exact: true })).toBeVisible();

	await visit(page, '/examples?example=ConfirmDialog');
	await api.getByRole('button', { name: 'Methods', exact: true }).press('Enter');
	await expect(api.getByRole('heading', { name: 'Instance methods' })).toBeVisible();
	await expect(api.getByText(/requestConfirmation<TValue>/)).toContainText('Promise<TValue>');
	await expect(api.getByText(/request_confirmation<TValue>/)).toContainText('Promise<TValue>');
	await expect(
		api.getByText('Deprecated. Use requestConfirmation.', { exact: true })
	).toBeVisible();
	await expect(api.getByRole('table')).toHaveCount(0);

	await api.getByRole('button', { name: 'Types', exact: true }).press('Enter');
	await api.locator('summary').filter({ hasText: 'ConfirmDialogState' }).press('Enter');
	await expect(api.getByText('Use the destructive button', { exact: false })).toBeVisible();
});

test('inherited attributes render on keyboard expansion and clear on collapse', async ({
	page
}) => {
	const chunk = watchChunks(page);
	const attributes = chunk('virtual:starlight-api/attributes');
	await visit(page, '/examples?example=Button');
	const api = page.getByRole('region', { name: 'API reference' });
	const inherited = api.getByRole('table', {
		name: 'Button inherited HTML attributes',
		includeHidden: true
	});
	const summary = api.locator('summary').filter({ hasText: 'Inherited HTML attributes' });
	await expect(summary).toBeVisible();
	expect(attributes.count()).toBe(0);
	await expect(inherited).toHaveCount(0);
	await summary.press('Enter');
	await expect(inherited.getByRole('rowheader', { name: 'type', exact: true })).toBeVisible();
	expect(attributes.count()).toBe(1);
	await expect(summary).toBeFocused();
	await summary.press('Enter');
	await expect(inherited).toHaveCount(0);
});

test('API search opens matching inherited attributes without manual expansion', async ({
	page
}) => {
	await visit(page, '/examples?example=Button');
	const api = page.getByRole('region', { name: 'API reference' });
	const inherited = api.getByRole('table', { name: 'Button inherited HTML attributes' });
	const search = api.getByRole('searchbox', { name: 'Filter API' });
	await search.fill('aria-label');
	await expect(inherited.getByRole('rowheader', { name: 'aria-label', exact: true })).toBeVisible();
	await expect(inherited.getByRole('rowheader', { name: 'type', exact: true })).toHaveCount(0);
});

test('callback filters include inherited events before the attributes are opened', async ({
	page
}) => {
	await visit(page, '/examples?example=Button');
	const api = page.getByRole('region', { name: 'API reference' });
	const callbacks = api.getByRole('button', { name: 'Callbacks', exact: true });
	await callbacks.press('Enter');
	const inherited = api.getByRole('table', { name: 'Button inherited HTML attributes' });
	await expect(inherited.getByRole('rowheader', { name: 'onkeydown', exact: true })).toBeVisible();
	await expect(inherited.getByRole('rowheader', { name: 'type', exact: true })).toHaveCount(0);
	await expect(callbacks).toBeFocused();
});

test('CSS variables are searchable by name and include defaults from shared styles', async ({
	page
}) => {
	await visit(page, '/examples?example=MultiSelect');
	const api = page.getByRole('region', { name: 'API reference' });
	const search = api.getByRole('searchbox', { name: 'Filter API' });
	const variables = api.getByRole('table', { name: 'Select CSS variables' });

	await search.fill('--select-item-icon-size');
	const icon = variables.getByRole('row').filter({ hasText: '--select-item-icon-size' });
	await expect(icon.getByRole('cell', { name: '1.125rem', exact: true })).toBeVisible();
	await search.fill('--input-border-radius');
	await expect(variables.getByText('var(--border-radius)', { exact: true })).toBeVisible();
	await search.fill('--menu-item-padding');
	await expect(variables.getByRole('rowheader', { name: '--menu-item-padding' })).toBeVisible();
	await search.fill('--available-height');
	await expect(api.getByRole('status')).toHaveText('No matching API entries.');
	await search.fill('--card-overflow');
	await expect(api.getByRole('status')).toHaveText('No matching API entries.');
});

test('composed controls document only the parts they expose', async ({ page }) => {
	for (const [component, included, excluded] of [
		['Accordion', '--expanding-container-expanded-height', '--expanding-container-expanded-width'],
		['Island', '--expanding-container-expanded-width', '--expanding-container-expanded-height'],
		['TimePicker', '--sl-exit', '--popover-padding'],
		['Input', '--input-label-gap', '--spacing-f2'],
		['Calendar', '--sl-surface', '--input-font-size'],
		['DatePicker', '--input-font-size', '--sl-surface']
	]) {
		await visit(page, '/examples?example=' + component);
		const api = page.getByRole('region', { name: 'API reference' });
		await api.locator('summary').filter({ hasText: 'CSS variables' }).press('Enter');
		const variables = api.getByRole('table', { name: component + ' CSS variables' });
		await expect(variables.getByRole('rowheader', { name: included, exact: true })).toBeVisible();
		await expect(variables.getByRole('rowheader', { name: excluded, exact: true })).toHaveCount(0);
	}
});

test('CSS variables include styles shared through component imports', async ({ page }) => {
	await visit(page, '/examples?example=CheckBox');
	const api = page.getByRole('region', { name: 'API reference' });
	await api.getByRole('searchbox', { name: 'Filter API' }).fill('--checkbox-box-size');
	const row = api.getByRole('row').filter({ hasText: '--checkbox-box-size' });
	await expect(row.getByRole('cell', { name: '1.125rem', exact: true })).toBeVisible();
});

test('scoped overrides reach an open drawer and its nested select menu', async ({ page }) => {
	await page.setViewportSize({ width: 1100, height: 780 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await visit(page, '/examples?example=Drawer');
	const api = page.getByRole('region', { name: 'API reference' });
	await api.getByRole('button', { name: 'CSS variables', exact: true }).press('Enter');
	const variables = api.getByRole('table', { name: 'Drawer CSS variables' });
	for (const name of ['--drawer-width', '--drawer-radius', '--drawer-padding']) {
		await expect(variables.getByRole('rowheader', { name, exact: true })).toBeVisible();
	}
	const preview = page.getByTestId('preview');
	await preview.evaluate((node) => {
		node.style.setProperty('--drawer-width', '345px');
		node.style.setProperty('--drawer-radius', '27px');
		node.style.setProperty('--drawer-padding', '23px');
		node.style.setProperty('--menu-background-color', 'rgb(31, 57, 91)');
		node.style.setProperty('--menu-item-padding', '8px 19px');
	});
	await preview.getByRole('button', { name: 'Open filters' }).press('Enter');
	const drawer = page.getByRole('dialog', { name: 'Observation filters' });
	const panel = drawer.locator('.sl-drawer');
	await expect(panel).toHaveCSS('width', '345px');
	await expect(panel).toHaveCSS('border-top-left-radius', '27px');
	await expect(panel.locator('header')).toHaveCSS('padding-top', '23px');

	await drawer.getByRole('button', { name: /^Region/ }).press('Enter');
	const option = drawer.getByRole('menuitem', { name: 'Southern sky' });
	await expect(option).toHaveCSS('padding-left', '19px');
	await expect(drawer.locator('.menu-popover')).toHaveCSS('background-color', 'rgb(31, 57, 91)');
});

test('the pressed button radius overrides the resting radius only during a press', async ({
	page
}) => {
	await visit(page, '/examples?example=Button');
	const api = page.getByRole('region', { name: 'API reference' });
	await api.getByRole('searchbox', { name: 'Filter API' }).fill('--button-pressed-radius');
	await expect(api.getByRole('rowheader', { name: '--button-pressed-radius' })).toBeVisible();
	const preview = page.getByTestId('preview');
	await preview.evaluate((node) => {
		node.style.setProperty('--button-border-radius', '24px');
		node.style.setProperty('--button-pressed-radius', '7px');
		node.style.setProperty('--sl-duration', '0s');
	});
	const button = preview.getByRole('button', { name: 'Save changes' });
	await button.hover();
	await expect(button).toHaveCSS('border-top-left-radius', '24px');
	await page.mouse.down();
	await expect(button).toHaveCSS('border-top-left-radius', '7px');
	await page.mouse.up();
	await expect(button).toHaveCSS('border-top-left-radius', '24px');
});

test('a density container passes its custom spacing to a card', async ({ page }) => {
	await page.setViewportSize({ width: 1100, height: 780 });
	await visit(page, '/examples?example=Card');
	const api = page.getByRole('region', { name: 'API reference' });
	await api.getByRole('searchbox', { name: 'Filter API' }).fill('--sl-spacing');
	await expect(api.getByRole('rowheader', { name: '--sl-spacing', exact: true })).toBeVisible();
	const preview = page.getByTestId('preview');
	const card = preview.locator('.sl-card');
	await expect(card).toHaveCSS('padding-top', '15px');
	await preview.evaluate((node) => {
		node.dataset.slDensity = 'compact';
		node.style.setProperty('--sl-spacing', '18px');
	});
	await expect(card).toHaveCSS('padding-top', '18px');
	await expect(card).toHaveCSS('padding-left', '18px');
});

test('accessibility guidance can be filtered for dialogs and components without styling', async ({
	page
}) => {
	await visit(page, '/examples?example=ConfirmDialog');
	const api = page.getByRole('region', { name: 'API reference' });
	const categories = api.getByRole('group', { name: 'API categories' });
	await categories.getByRole('button', { name: 'Accessibility', exact: true }).press('Enter');
	const checklist = api.getByRole('list', { name: 'ConfirmDialog accessibility checklist' });
	await expect(checklist.getByText(/safe cancel action/)).toBeVisible();
	await api.getByRole('searchbox', { name: 'Filter API' }).fill('opener focus');
	await expect(checklist.getByRole('listitem')).toHaveCount(1);

	await visit(page, '/examples?example=LocaleProvider');
	await categories.getByRole('button', { name: 'CSS variables', exact: true }).press('Enter');
	await expect(api.getByText('This component exposes no CSS variables.')).toBeVisible();
	await categories.getByRole('button', { name: 'Accessibility', exact: true }).press('Enter');
	await expect(
		api
			.getByRole('list', { name: 'LocaleProvider accessibility checklist' })
			.getByText(/lang and dir/)
	).toBeVisible();
});

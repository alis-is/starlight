const openers = {
	AlertDialog: ['Show alert'],
	Calendar: [/Choose month and year/],
	Combobox: ['Destination', 'Alt+ArrowDown', 'combobox'],
	ColorPicker: ['Brand color', 'Alt+ArrowDown', 'textbox'],
	CommandPalette: ['Open commands'],
	ConfirmDialog: ['Archive project'],
	CustomDialog: ['Create project'],
	DatePicker: ['Choose date'],
	DateRangePicker: ['Choose date range'],
	DateTimePicker: ['Choose date and time'],
	Drawer: ['Open filters'],
	Expander: ['How do I return my order?'],
	ExpandingContainer: ['Sending a gift', 'Space', 'checkbox'],
	FileDialog: ['Choose file'],
	Island: ['Toggle tools'],
	Menu: [/Sort by/, 'ArrowDown'],
	MultiSelect: [/Workshop topics/],
	NavMenu: ['Workspace'],
	NavMenuItem: ['Saved notes'],
	Overlay: ['View details'],
	Popover: ['Map layers'],
	ProgressDialog: ['Start export'],
	PromptDialog: ['Rename project'],
	Select: [/^Planet/],
	SelectDialog: ['Choose planet', 'Enter'],
	SplitButton: ['Save options', 'ArrowDown'],
	TerminalDialog: ['View build log'],
	TimePicker: ['Reminder time', 'Alt+ArrowDown', 'textbox'],
	TimeRangePicker: ['Choose time range'],
	Toaster: ['Archive draft'],
	Toggle: ['Email me a weekly digest', 'Space', 'switch']
};

export async function openExample(page, base, example, standalone = true) {
	const url = new URL('examples', base.endsWith('/') ? base : base + '/');
	url.searchParams.set('example', example);
	if (standalone) url.searchParams.set('preview', '1');
	await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 30000 });
	await page.locator('.app-layout[data-ready]').waitFor({ state: 'attached', timeout: 20000 });
	if (standalone) {
		await page
			.getByRole('heading', { name: example + ' preview', exact: true })
			.waitFor({ state: 'attached', timeout: 20000 });
	}
	const preview = page.getByTestId('preview');
	await preview.waitFor({ timeout: 20000 });
	await preview.getByText('Loading ' + example + '…', { exact: true }).waitFor({ state: 'hidden' });
	// Let computed properties update immediately while preserving the CSS
	// transition durations, easing and property lists under inspection.
	await page.addStyleTag({
		content: '*, *::before, *::after, *::backdrop { transition-delay: -10s !important; }'
	});
}

export async function exerciseExample(page, name, inspect) {
	const canvas = page.getByTestId('preview');
	async function dismiss() {
		// Keep the panel mounted long enough to inspect its real exit transition.
		await page.addStyleTag({
			content: '.sl-popover, .menu-popover { transition-delay: 0s !important; }'
		});
		await page.keyboard.press('Escape');
		await inspect('closing');
	}
	const firstControl = canvas
		.locator(
			'input:not([type=hidden]):not([disabled]):visible, textarea:not([disabled]):visible, button:not([disabled]):visible, [tabindex="0"]:visible'
		)
		.first();
	if (await firstControl.count()) {
		await firstControl.hover({ force: true });
		await inspect('hover');
		await firstControl.focus();
		await page.keyboard.press('Shift');
		await inspect('hover and keyboard focus');
		if (name === 'Button' || name === 'ButtonGroup' || name === 'CopyButton') {
			await page.mouse.down();
			await inspect('pointer press');
			await page.mouse.up();
		}
	}

	if (name === 'ContextMenu') {
		await canvas.getByText('Perseid observations', { exact: true }).click({ button: 'right' });
		await page.getByRole('menu').waitFor();
		await inspect('context menu open');
		await page.getByRole('menuitem', { name: 'Archive', exact: true }).press('Enter');
		await canvas.getByText('Perseid observations', { exact: true }).click({ button: 'right' });
		await page.getByRole('menu').waitFor();
		await inspect('context menu with disabled action');
		await dismiss();
	}
	if (name === 'Tooltip') {
		await canvas.getByRole('button', { name: 'Pin note' }).hover();
		await page.getByRole('tooltip').filter({ hasText: 'Keep this note' }).waitFor();
		await inspect('tooltip open');
	}
	if (name === 'Button') {
		for (const variant of ['secondary', 'destructive']) {
			await page.getByRole('button', { name: /^Variant/ }).press('Enter');
			await page.getByRole('menuitem', { name: variant, exact: true }).press('Enter');
			await canvas.getByRole('button').hover();
			await inspect(variant + ' hover');
			await page.mouse.move(0, 0);
			await inspect(variant + ' resting');
		}
		await page.getByText('Disabled', { exact: true }).first().click();
		await inspect('disabled');
	}
	if (name === 'FeedbackStates') {
		await canvas
			.getByRole('button', { name: /Import/ })
			.first()
			.press('Enter');
		await inspect('loading');
		await canvas.getByText('Archive unavailable', { exact: true }).waitFor();
		await inspect('error');
	}
	if (name === 'SplitPane' || name === 'List') {
		const control =
			name === 'SplitPane'
				? canvas.getByRole('separator').first()
				: canvas.locator('.sl-list-remove').first();
		await control.press('Shift');
		await inspect('keyboard focus');
	}
	if (name === 'DataGrid') {
		const row = canvas.getByRole('row').nth(1);
		await row.getByRole('checkbox').press('Space');
		await inspect('row selected');
	}
	if (name === 'Stepper') {
		await canvas.getByRole('button', { name: 'Continue' }).press('Enter');
		await inspect('one step complete');
	}
	if (name === 'NativeInputs') {
		const input = canvas.getByLabel('Contact email');
		await input.focus();
		const client = await page.context().newCDPSession(page);
		await client.send('Autofill.enable');
		const { root } = await client.send('DOM.getDocument');
		const { nodeId } = await client.send('DOM.querySelector', {
			nodeId: root.nodeId,
			selector: '[data-testid="preview"] input[autocomplete=email]'
		});
		const { node } = await client.send('DOM.describeNode', { nodeId });
		await client.send('Autofill.trigger', {
			fieldId: node.backendNodeId,
			address: {
				fields: [
					{ name: 'NAME_FULL', value: 'Example Observer' },
					{ name: 'EMAIL_ADDRESS', value: 'example@example.org' },
					{ name: 'ADDRESS_HOME_COUNTRY', value: 'US' }
				]
			}
		});
		await canvas.locator('input[autocomplete=email]:autofill').waitFor({ state: 'attached' });
		await inspect('native autofill');
	}
	const opener = openers[name];
	if (!opener) return;
	const [label, key = 'Enter', role = 'button'] = opener;
	const trigger = (name === 'SelectDialog' ? page : canvas)
		.getByRole(role, { name: label })
		.first();
	await trigger.press(key);
	const menus = ['Menu', 'Select', 'MultiSelect', 'SplitButton', 'Combobox'];
	if (menus.includes(name)) await page.locator('.menu-popover.open').waitFor({ state: 'attached' });
	const picker = [
		'DatePicker',
		'DateRangePicker',
		'DateTimePicker',
		'TimePicker',
		'TimeRangePicker'
	].includes(name);
	if (picker) {
		await page.locator('.sl-popover').waitFor({ state: 'attached' });
	}
	if (
		name.endsWith('Dialog') ||
		['Overlay', 'Drawer', 'Popover', 'CommandPalette', 'ColorPicker'].includes(name)
	) {
		await page.getByRole('dialog').or(page.getByRole('alertdialog')).last().waitFor();
	}
	await inspect('after opening or toggling');
	if (name === 'Calendar') {
		const year = canvas.locator('.calendar-jump input');
		await year.hover();
		await inspect('year hover');
		await year.focus();
		await inspect('year focus');
	}
	if (name === 'SelectDialog' || name === 'Drawer') {
		const choice = page
			.getByRole('dialog')
			.last()
			.locator('button[aria-haspopup="menu"], button[aria-haspopup="listbox"]')
			.first();
		if (await choice.count()) {
			await choice.press('ArrowDown');
			await page.locator('.menu-popover.open').waitFor({ state: 'attached' });
			await inspect('nested select open');
		}
	}
	if (menus.includes(name) || name === 'SelectDialog') {
		const option = page
			.locator('[role="option"], [role="menuitem"]')
			.filter({ visible: true })
			.first();
		if (await option.count()) {
			await option.hover();
			await inspect('option hover');
		}
		await dismiss();
	} else if (picker || ['Popover', 'Drawer', 'ColorPicker', 'CommandPalette'].includes(name)) {
		await dismiss();
	}
}

export async function inspectNativeSlider(page, pending) {
	const client = await page.context().newCDPSession(page);
	try {
		await client.send('DOM.enable');
		await client.send('CSS.enable');
		const { root } = await client.send('DOM.getDocument');
		const selector = '[data-testid="preview"] input[type=range]';
		const { nodeId } = await client.send('DOM.querySelector', { nodeId: root.nodeId, selector });
		const { node } = await client.send('DOM.describeNode', { nodeId, depth: -1, pierce: true });
		const parts = new Map();
		function visit(node) {
			for (let index = 0; index < (node.attributes?.length ?? 0); index += 2) {
				if (node.attributes[index] === 'id')
					parts.set(node.attributes[index + 1], node.backendNodeId);
			}
			for (const child of node.children ?? []) visit(child);
		}
		for (const shadow of node.shadowRoots ?? []) visit(shadow);
		if (!parts.has('thumb') || !parts.has('track')) return {};
		const {
			nodeIds: [track, thumb]
		} = await client.send('DOM.pushNodesByBackendIdsToFrontend', {
			backendNodeIds: [parts.get('track'), parts.get('thumb')]
		});
		await page.locator(selector).focus();
		await page.keyboard.press('Shift');
		const probes = [
			['--slider-track-color', track, 'background-image', 'red', 'blue'],
			['--slider-track-height', track, 'height', '7px', '11px'],
			['--slider-thumb-color', thumb, 'background-color', 'red', 'blue'],
			['--slider-thumb-border-color', thumb, 'border-left-color', 'red', 'blue'],
			['--progress-bar-background-color', track, 'background-image', 'red', 'blue'],
			['--accent', track, 'background-image', 'red', 'blue'],
			['--accent-contrast', thumb, 'border-left-color', 'red', 'blue'],
			['--sl-duration', thumb, 'transition-duration', '120ms', '170ms'],
			['--sl-spring', thumb, 'transition-timing-function', 'linear', 'ease-in'],
			['--sl-focus-ring', thumb, 'outline-color', '3px solid red', '5px solid blue']
		];
		const observed = {};
		for (const [name, nodeId, property, first, second] of probes) {
			if (!pending.some((variable) => variable.name === name)) continue;
			async function computedValue(value) {
				await page.locator('html').evaluate(
					(node, [name, value]) => {
						if (value) node.style.setProperty(name, value);
						else node.style.removeProperty(name);
					},
					[name, value]
				);
				const { computedStyle } = await client.send('CSS.getComputedStyleForNode', { nodeId });
				return computedStyle.find(({ name }) => name === property)?.value;
			}
			const before = await computedValue();
			try {
				const one = await computedValue(first);
				const two = await computedValue(second);
				if (one && two && one !== two) {
					const pseudo =
						nodeId === track ? '::-webkit-slider-runnable-track' : '::-webkit-slider-thumb';
					observed[name] = {
						selector: selector + pseudo,
						property,
						before,
						values: [one, two],
						source: 'components/Slider.svelte',
						scope: 'root'
					};
				}
			} finally {
				await computedValue();
			}
		}
		return observed;
	} finally {
		await client.detach();
	}
}

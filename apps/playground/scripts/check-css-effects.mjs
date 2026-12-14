// Run against the Vite development server so each stylesheet retains its source path.
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { writeFile } from 'node:fs/promises';
import { collectComponentCssReference } from './api-reference.ts';
import { inspectCssEffects } from './css-effects-browser.mjs';
import { openExample, exerciseExample, inspectNativeSlider } from './css-effects-states.mjs';

const requested = process.argv.slice(2);
let base = /^https?:\/\//.test(requested[0]) ? requested.shift() : undefined;
const reportPath = process.env.STARLIGHT_CSS_REPORT && resolve(process.env.STARLIGHT_CSS_REPORT);
let server;
const root = fileURLToPath(new URL('../../../src/lib/', import.meta.url));
const reference = await collectComponentCssReference(root);
const names = requested.length ? requested : [...reference.keys()];
const browser = await chromium.launch({ channel: 'chromium' });
const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
const report = {};
const cases = new Map();
for (const [group, components] of Object.entries({
	dialog: [
		'AlertDialog',
		'CustomDialog',
		'FileDialog',
		'Overlay',
		'ProgressDialog',
		'PromptDialog',
		'SelectDialog',
		'TerminalDialog',
		'CommandPalette',
		'Drawer'
	],
	menu: ['Menu', 'Select', 'Combobox', 'SplitButton', 'NavMenu', 'NavMenuItem', 'NavHamburgerIcon'],
	field: [
		'FileInput',
		'Input',
		'NumberInput',
		'PinInput',
		'RangeSlider',
		'Calendar',
		'ColorPicker',
		'TagInput',
		'Toggle',
		'SegmentedControl'
	],
	feedback: [
		'Alert',
		'Badge',
		'Card',
		'CopyButton',
		'ExpandingContainer',
		'Island',
		'Separator',
		'Stat',
		'Terminal',
		'Timeline',
		'Toaster',
		'Tooltip'
	]
})) {
	for (const name of components) cases.set(name, group);
}
const fixtures = new Set([
	...cases.keys(),
	'Accordion',
	'Button',
	'CheckBox',
	'ConfirmDialog',
	'DataGrid',
	'DatePicker',
	'DateRangePicker',
	'DateTimePicker',
	'Icon',
	'List',
	'Radio',
	'RadioGroup',
	'Slider',
	'Spinner',
	'Stepper',
	'Tabs',
	'Textarea',
	'TimePicker',
	'TimeRangePicker',
	'TreeView'
]);
try {
	if (!base) {
		// SvelteKit loads its configuration relative to the playground.
		process.chdir(fileURLToPath(new URL('../', import.meta.url)));
		const { createServer } = await import('vite');
		server = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1' } });
		await server.listen();
		base = server.resolvedUrls.local[0];
	}
	for (const name of names) {
		const entry = reference.get(name);
		if (!entry) throw new Error(`Unknown component ${name}`);
		const group = cases.get(name);
		const observed = {};
		const errors = [];
		async function check(example, viewport, fixture = false) {
			const page = await context.newPage();
			page.on('pageerror', (error) => errors.push({ example, viewport, error: error.message }));
			// ResizeObserver reports delivery loops through ErrorEvent without an
			// exception object, so Playwright's pageerror alone misses them.
			await page.addInitScript(() => {
				window.addEventListener('error', (event) => {
					if (event.message.includes('ResizeObserver')) console.error(event.message);
				});
			});
			page.on('console', (message) => {
				if (message.type() === 'error' && message.text().includes('ResizeObserver'))
					errors.push({ example, viewport, error: message.text() });
			});
			page.setDefaultTimeout(5000);
			try {
				if (viewport === 'touch') {
					await page.setViewportSize({ width: 390, height: 780 });
					const client = await context.newCDPSession(page);
					await client.send('Emulation.setTouchEmulationEnabled', { enabled: true });
				}
				await openExample(page, base, example, name !== 'Button');
				if (name === 'Toaster') {
					await page.addStyleTag({
						content: '.sl-toast { animation-play-state: paused !important }'
					});
				}
				if (fixture) {
					const url = new URL('src/lib/testing/css-effects-fixture.ts', base.replace(/\/?$/, '/'));
					await page.evaluate(
						async ({ name, url, group }) => {
							const { mountCssFixture } = await import(url);
							const target = document.createElement('div');
							target.dataset.cssFixture = '';
							target.dataset.slTheme = '';
							document.querySelector('[data-testid="preview"]').after(target);
							await mountCssFixture(name, target);
							if (group) {
								const { mountCases } = await import(new URL(group + '-cases.ts', url).href);
								await mountCases(name, target);
							}
						},
						{ name, url: url.href, group }
					);
				}
				async function inspect(state) {
					const pending = entry.variables.filter(({ name }) => !observed[name]);
					if (!pending.length) return;
					const results = await page.evaluate(inspectCssEffects, {
						parts: entry.parts,
						variables: pending,
						scope: fixture && (name === 'Button' || name === 'CopyButton') ? 'fixture' : 'root'
					});
					for (const [variable, evidence] of Object.entries(results)) {
						observed[variable] = { example, viewport, state, ...evidence };
					}
					if (
						state === 'pointer press' ||
						observed['--sl-pressed'] ||
						!pending.some(({ name }) => name === '--sl-pressed')
					)
						return;
					const point = await page.evaluate(inspectCssEffects, {
						parts: entry.parts,
						pressTarget: true
					});
					if (!point) return;
					await page.mouse.move(...point);
					await page.mouse.down();
					try {
						await inspect('pointer press');
					} finally {
						// Release outside the control to avoid activating the action.
						await page.mouse.move(0, 0);
						await page.mouse.up();
					}
				}
				await inspect(fixture ? 'additional public props' : 'default');
				if (
					!fixture &&
					entry.parts.includes('internal/FieldMessage.svelte') &&
					!observed['--sl-ease']
				) {
					// Hold the transient message state while probing its animation shorthand.
					const message = page
						.getByTestId('preview')
						.locator('[aria-live="polite"]:has(> .sl-field-hint)')
						.first();
					if (await message.count()) {
						await message.evaluate((node) => node.classList.add('changing'));
						await inspect('field message change');
					}
				}
				if (!fixture) await exerciseExample(page, example, inspect);
				else if (group) {
					const { exerciseCases } = await import('./' + group + '-cases.mjs');
					await exerciseCases(page, name, inspect);
				}
				if (name === 'Slider') {
					const pending = entry.variables.filter(({ name }) => !observed[name]);
					const native = await inspectNativeSlider(page, pending);
					for (const [variable, evidence] of Object.entries(native)) {
						observed[variable] = { example, viewport, state: 'native track or thumb', ...evidence };
					}
				}
				if (fixture && name === 'PinInput') {
					// The core theme sets an input border. Exercise the optional fallback in
					// a theme which instead uses the common surface border for digit dividers.
					await page
						.locator('[data-css-fixture]')
						.evaluate((node) => node.style.setProperty('--input-border-color', 'initial'));
					await inspect('digit dividers with no input border override');
				}
				if (fixture && name === 'DataGrid') {
					const fixture = page.locator('[data-css-fixture]');
					await fixture.getByRole('button', { name: 'Columns', exact: true }).press('Enter');
					await fixture.getByRole('button', { name: 'Reset columns' }).waitFor();
					await inspect('column settings');
					await fixture.getByRole('gridcell', { name: 'Notebook' }).press('F2');
					const editor = fixture.getByRole('textbox', { name: 'Edit Supplies' });
					await editor.fill('');
					await editor.press('Enter');
					await inspect('invalid cell editor');
				}
				if (fixture && name === 'Icon') {
					const button = page.locator('[data-css-fixture] button');
					await button.evaluate((node) => node.style.setProperty('--icon-size', '24px'));
					await button.focus();
					await page.keyboard.press('Shift');
					await inspect('interactive icon focus');
				}
			} catch (error) {
				errors.push({ example, viewport, error: error.message });
			} finally {
				await page.close();
			}
		}
		if (entry.variables.length) await check(name, 'desktop');
		if (name === 'Select') await check('MultiSelect', 'desktop');
		if (name === 'Input') await check('NativeInputs', 'desktop');
		if (name === 'EmptyState') await check('FeedbackStates', 'desktop');
		if (fixtures.has(name) && entry.variables.some(({ name }) => !observed[name])) {
			await check(name, 'desktop', true);
		}
		if (
			entry.variables.some(
				({ name }) =>
					!observed[name] &&
					[
						'--sl-touch-target',
						'--dialog-background-color',
						'--dialog-viewport-padding',
						'--sl-elevation-3'
					].includes(name)
			)
		) {
			await check(name, 'touch');
			if (
				group &&
				!observed['--sl-touch-target'] &&
				entry.variables.some((v) => v.name === '--sl-touch-target')
			)
				await check(name, 'touch', true);
		}
		const missed = entry.variables.filter((variable) => !observed[variable.name]);
		report[name] = { observed, missed, errors };
		if (missed.length) console.error(name, missed.map((v) => v.name).join(' '));
		for (const error of errors) console.error(error.example, error.viewport, error.error);
		console.log(
			`${name} ${Object.keys(observed).length}/${entry.variables.length}${errors.length ? ` (${errors.length} fixture errors)` : ''}`
		);
	}
} finally {
	await Promise.all([browser.close(), server?.close()]);
	if (reportPath) await writeFile(reportPath, JSON.stringify(report, null, '\t') + '\n');
}
const entries = Object.values(report);
const observed = entries.reduce((sum, entry) => sum + Object.keys(entry.observed).length, 0);
const missed = entries.reduce((sum, entry) => sum + entry.missed.length, 0);
const verifiedNames = new Set(entries.flatMap((entry) => Object.keys(entry.observed)));
const unverifiedNames = new Set(entries.flatMap((entry) => entry.missed.map(({ name }) => name)));
for (const name of verifiedNames) unverifiedNames.delete(name);
console.log(`Observed ${observed}/${observed + missed} component-variable pairs in Chromium.`);
console.log(
	`Observed ${verifiedNames.size}/${verifiedNames.size + unverifiedNames.size} distinct variables.`
);
if (unverifiedNames.size)
	console.log(`Pending distinct variables: ${[...unverifiedNames].sort().join(', ')}`);
if (missed) console.log(`${missed} documented component settings had no observed effect.`);
if (missed || entries.some((entry) => entry.errors.length)) {
	process.exitCode = 1;
}

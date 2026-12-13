// Run from the repository root with node apps/playground/scripts/profile.mjs.
// Override PROFILE_ROWS=80,1000, PROFILE_CPU=1,4, PROFILE_SAMPLES=5, or PROFILE_MOTION=reduce.
// Set CHROMIUM_PATH to use a local Chromium executable or PROFILE_LIB to compare a source snapshot.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { buildProfile, loadProfile } from './profile-browser.mjs';
import { measure, metrics, summarize } from './profile-interactions.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const lib = resolve(process.env.PROFILE_LIB ?? resolve(root, '../../src/lib'));
const entry = resolve(root, 'profile.js');
const component = resolve(root, 'src/lib/Profile.svelte');
const rowCounts = (process.env.PROFILE_ROWS ?? '80,1000').split(',').map(Number);
const rates = (process.env.PROFILE_CPU ?? '1,4').split(',').map(Number);
const repetitions = Number(process.env.PROFILE_SAMPLES ?? 5);
const reducedMotion = process.env.PROFILE_MOTION ?? 'no-preference';
if (rowCounts.some((count) => !Number.isInteger(count) || count < 20)) {
	throw new Error('PROFILE_ROWS requires comma-separated integers of at least 20 for scrolling');
}
if (rates.some((rate) => !Number.isFinite(rate) || rate < 1)) {
	throw new Error('PROFILE_CPU requires comma-separated numbers of at least 1');
}
if (!Number.isInteger(repetitions) || repetitions < 1) {
	throw new Error('PROFILE_SAMPLES requires a positive integer');
}

const bundle = await buildProfile(entry, [
	{
		name: 'profile-fixture',
		// Intercept fixture imports before Vite resolves them to the live checkout.
		enforce: 'pre',
		generateBundle() {
			const modules = new Set(this.getModuleIds());
			for (const name of ['DataGrid', 'List', 'Select', 'DatePicker', 'Form']) {
				const path = resolve(lib, 'components', name + '.svelte');
				if (!modules.has(path)) this.error('Profile did not load ' + path);
			}
		},
		resolveId(id, importer) {
			if (id === entry) return id;
			const libraryPath = '../../../../src/lib/';
			if (importer === component && id.startsWith(libraryPath))
				return resolve(lib, id.slice(libraryPath.length));
			if (id === '@profile-lib/core.sass') return resolve(lib, 'core.sass');
		},
		load(id) {
			if (id !== entry) return;
			return `
				import { mount, unmount, tick } from 'svelte';
				import Profile from ${JSON.stringify(component)};
				import '@profile-lib/core.sass';

				const mountProfile = (props) => mount(Profile, { target: document.body, props });
				let instance;
				window.remountProfile = async (props) => {
					if (instance) await unmount(instance);
					instance = mountProfile(props);
					await tick();
				};
				window.cycleProfile = async (props, cycles) => {
					const start = performance.now();
					for (let i = 0; i < cycles; i++) {
						const current = mountProfile(props);
						await tick();
						if (!document.body.firstElementChild) throw new Error('Empty mount');
						await unmount(current);
					}
					return (performance.now() - start) / cycles;
				};
			`;
		}
	}
]);

const selectTrigger = '.select-trigger';
const selectOptions = '[role="listbox"] [role="option"]';
const pickerTrigger = '.picker-trigger';
const listRows = '.sl-list-items > li:not([inert])';
const grid = '.sl-data-grid';
const gridRows = `${grid} > .body`;
const startCount = rowCounts[0];

function workloads() {
	const scenarios = [
		{
			kind: 'Form',
			count: 40,
			action: 'Validate edit',
			target: '[name="field-0"]',
			key: 'x',
			result: '[name="field-0"][aria-invalid="true"]'
		},
		{
			kind: 'DatePicker',
			count: 1,
			action: 'Open calendar',
			target: pickerTrigger,
			result: '[role="grid"][aria-label="June 2026"]'
		},
		{
			kind: 'DatePicker',
			count: 1,
			action: 'Next month',
			prepare: pickerTrigger,
			target: '[aria-label="Next month"]',
			result: '[role="grid"][aria-label="July 2026"]'
		}
	];
	for (const count of rowCounts) {
		const matching = Math.ceil(count / 10);
		scenarios.push(
			{
				kind: 'Select',
				count,
				action: 'Open dropdown',
				target: selectTrigger,
				result: selectOptions,
				counted: selectOptions
			},
			{
				kind: 'Select',
				count,
				action: 'Filter options',
				prepare: selectTrigger,
				target: '.menu-search',
				key: 'm',
				result: count >= 100 ? `${selectOptions}[aria-setsize="${matching}"]` : selectOptions,
				expectedCount: count < 100 ? matching : undefined,
				counted: selectOptions
			},
			{
				kind: 'List',
				count,
				action: 'Filter items',
				target: '.sl-list input[type="search"]',
				key: 'm',
				result: listRows,
				expectedCount: matching,
				counted: listRows
			},
			{
				kind: 'List',
				count,
				action: 'Remove item',
				target: '.sl-list-remove',
				result: listRows,
				expectedCount: count - 1,
				counted: listRows
			}
		);
		for (const kind of ['DataGrid', 'Virtual DataGrid']) {
			const isVirtual = kind === 'Virtual DataGrid';
			scenarios.push(
				{
					kind,
					count,
					action: 'Filter rows',
					target: 'input[type="search"]',
					key: 'm',
					result: isVirtual ? `${grid}[aria-rowcount="${matching + 1}"]` : gridRows,
					expectedCount: isVirtual ? undefined : matching,
					counted: gridRows
				},
				{
					kind,
					count,
					action: 'Sort rows',
					target: '.sort-button',
					result: '[aria-sort="ascending"]',
					counted: gridRows,
					verify: async (page) =>
						(await page.locator(`${gridRows} > :nth-child(2)`).first().textContent()) === '1'
				},
				{
					kind,
					count,
					action: 'Select all rows',
					target: '[aria-label="Select all rows"]',
					result: `[data-selected-count="${count}"]`,
					counted: gridRows,
					verify: async (page) =>
						(await page.locator(`${gridRows}:not([aria-selected="true"])`).count()) === 0
				}
			);
		}
		scenarios.push({
			kind: 'Virtual DataGrid',
			count,
			action: 'Scroll rows',
			target: grid,
			wheel: 540,
			result: `${grid}:not(:has(> [aria-rowindex="2"]))`,
			counted: gridRows
		});
	}
	return scenarios;
}

// Read retained objects after a warm-up. Two batches separate one-time runtime
// caches from growth proportional to the number of mount/unmount cycles.
async function lifecycle(page, session, kind, count) {
	await loadProfile(page, bundle);
	const results = [];
	let baseline;
	for (const cycles of [5, 50, 50]) {
		const mean = await page.evaluate(
			async ({ kind, count, cycles }) => {
				const ms = await window.cycleProfile({ kind, count }, cycles);
				await new Promise(requestAnimationFrame);
				await new Promise(requestAnimationFrame);
				if (document.body.childElementCount)
					throw new Error('Unmount left elements in the document');
				return ms;
			},
			{ kind, count, cycles }
		);
		await session.send('HeapProfiler.collectGarbage');
		const sample = await metrics(session);
		baseline ??= sample;
		results.push({
			component: kind,
			cycles,
			'ms/cycle': +mean.toFixed(2),
			'retained KiB': Math.round(sample.JSHeapUsedSize / 1024),
			'change KiB': Math.round((sample.JSHeapUsedSize - baseline.JSHeapUsedSize) / 1024),
			'extra nodes': sample.Nodes - baseline.Nodes,
			'extra listeners': sample.JSEventListeners - baseline.JSEventListeners
		});
	}
	return results;
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
	const page = await browser.newPage({
		viewport: { width: 1024, height: 768 },
		locale: 'en-US',
		timezoneId: 'UTC',
		reducedMotion
	});
	page.setDefaultTimeout(5000);
	const session = await page.context().newCDPSession(page);
	await session.send('Performance.enable');
	const results = [];
	const cycles = [];
	for (const kind of ['List', 'DataGrid', 'Virtual DataGrid']) {
		cycles.push(...(await lifecycle(page, session, kind, startCount)));
	}
	console.log(
		`Mount and unmount at native speed, ${startCount} rows. Changes since warm-up after garbage collection.`
	);
	console.table(cycles);

	for (const rate of rates) {
		await session.send('Emulation.setCPUThrottlingRate', { rate });
		await loadProfile(page, bundle);
		const frameInterval = await page.evaluate(async () => {
			const gaps = [];
			let previous = await new Promise(requestAnimationFrame);
			for (let i = 0; i < 12; i++) {
				const next = await new Promise(requestAnimationFrame);
				gaps.push(next - previous);
				previous = next;
			}
			return gaps.sort((a, b) => a - b)[6];
		});
		console.log(
			`Profiling ${rate}x CPU with an idle frame interval of ${frameInterval.toFixed(1)} ms`
		);
		for (const scenario of workloads()) {
			const samples = [];
			for (let trial = 0; trial <= repetitions; trial++) {
				try {
					const sample = await measure(page, session, scenario, frameInterval);
					if (trial > 0) samples.push(sample);
				} catch (error) {
					throw new Error(`${scenario.kind} ${scenario.action} (${scenario.count}, ${rate}x CPU)`, {
						cause: error
					});
				}
			}
			results.push({
				CPU: `${rate}x`,
				size: scenario.count,
				component: scenario.kind,
				action: scenario.action,
				...summarize(samples)
			});
		}
	}

	console.log(
		`Chromium ${browser.version()}, prefers-reduced-motion ${reducedMotion}, ${repetitions} samples per action after warm-up.`
	);
	console.log(
		'Paint uses Chromium EventTiming when available. Ready is the next animation frame after the expected DOM state appeared.'
	);
	console.log(
		'Frame counts cover at least 500 ms after input and extend through the ready frame if later. Dropped counts come from Chromium PipelineReporter. Missed rAF is estimated from callback gaps.'
	);
	console.log(
		'Script, style and layout use CDP Performance counters over that window. Counts and durations are sample medians.'
	);
	console.table(results);
} finally {
	await browser.close();
}

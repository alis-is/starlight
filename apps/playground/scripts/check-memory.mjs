import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { buildProfile, loadProfile } from './profile-browser.mjs';

const fieldCount = 200;
const warmup = 6;
const pickerWarmup = 20;
const batchSize = 20;
const batches = 2;
const budgets = { heap: 256 * 1024, nodes: 8, listeners: 0 };
const bundle = await buildProfile(fileURLToPath(new URL('./memory-profile.js', import.meta.url)));

async function retained(page, session) {
	// Let queued layout, focus, and timer callbacks finish before collecting detached objects.
	await page.evaluate(async () => {
		await new Promise(requestAnimationFrame);
		await new Promise(requestAnimationFrame);
	});
	await session.send('HeapProfiler.collectGarbage');
	await session.send('HeapProfiler.collectGarbage');
	const { usedSize } = await session.send('Runtime.getHeapUsage');
	const { nodes, jsEventListeners } = await session.send('Memory.getDOMCounters');
	return { heap: usedSize, nodes, listeners: jsEventListeners };
}

const rows = [];
const failures = [];

function report(scenario, phase, cycles, times, sample, baseline = sample) {
	const changes = {};
	for (const key of Object.keys(budgets)) {
		changes[key] = sample[key] - baseline[key];
		if (changes[key] > budgets[key]) {
			const unit = key === 'heap' ? ' bytes' : '';
			failures.push(
				`${scenario} (${phase}) retained ${changes[key]} extra ${key}${unit}, limit ${budgets[key]}`
			);
		}
	}
	rows.push({
		scenario,
		phase,
		cycles,
		...Object.fromEntries(
			Object.entries(times).map(([name, time]) => [`${name} (ms)`, Number(time.toFixed(2))])
		),
		'heap (KiB)': Math.round(sample.heap / 1024),
		'Δ heap (KiB)': Math.round(changes.heap / 1024),
		'Δ nodes': changes.nodes,
		'Δ listeners': changes.listeners
	});
}

async function run(browser, { scenario, pickers = false, narrow = false }) {
	const page = await browser.newPage({
		viewport: { width: narrow ? 390 : 1024, height: 768 },
		reducedMotion: 'reduce'
	});
	try {
		const session = await page.context().newCDPSession(page);
		const errors = [];
		page.on('pageerror', (error) => errors.push(error));
		await loadProfile(page, bundle);
		const exercise = pickers
			? (cycles) => page.evaluate((options) => window.profilePickers(options), { cycles, narrow })
			: (cycles) =>
					page.evaluate((options) => window.profileForms(options), { cycles, fieldCount });

		if (pickers) await page.evaluate(() => window.mountPickers());
		const warmupCycles = pickers ? pickerWarmup : warmup;
		const times = await exercise(warmupCycles);
		const baseline = await retained(page, session);
		report(scenario, 'warm-up', warmupCycles, times, baseline);
		for (let batch = 1; batch <= batches; batch++) {
			const times = await exercise(batchSize);
			const sample = await retained(page, session);
			report(scenario, `batch ${batch}`, batchSize, times, sample, baseline);
		}

		if (pickers) {
			const unmount = (cycles) =>
				page.evaluate((options) => window.profilePickerUnmounts(options), { cycles, narrow });
			await page.evaluate((narrow) => window.unmountOpenPicker(narrow), narrow);
			const warmupTimes = await unmount(warmup);
			const unmounted = await retained(page, session);
			report(scenario, 'unmount warm-up', warmup, warmupTimes, unmounted);
			const times = await unmount(batchSize);
			const sample = await retained(page, session);
			report(scenario, 'unmount while open', batchSize, times, sample, unmounted);
		}
		if (errors.length) throw new AggregateError(errors, `Browser errors in ${scenario}`);
	} finally {
		await page.close();
	}
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
	console.log(
		`Chromium ${browser.version()}, reduced motion. ${fieldCount} fields per form cycle, six interactions per picker cycle.`
	);
	await run(browser, { scenario: 'Large form' });
	await run(browser, { scenario: 'Desktop pickers', pickers: true });
	await run(browser, { scenario: 'Narrow pickers', pickers: true, narrow: true });
	console.table(rows);
	if (failures.length) throw new Error(`Memory budget exceeded\n${failures.join('\n')}`);
} finally {
	await browser.close();
}

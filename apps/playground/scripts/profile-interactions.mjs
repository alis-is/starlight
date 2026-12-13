const sampleWindow = 500;
const inputMark = 'starlight-profile-input';
const endMark = 'starlight-profile-end';

export async function metrics(session) {
	const { metrics } = await session.send('Performance.getMetrics');
	return Object.fromEntries(metrics.map(({ name, value }) => [name, value]));
}

function observe({ target, type, result, expectedCount, sampleWindow, inputMark, endMark }) {
	const matches = () => {
		if (expectedCount !== undefined)
			return document.querySelectorAll(result).length === expectedCount;
		return !!document.querySelector(result);
	};
	if (matches()) throw new Error(`Result already present before input: ${result}`);

	window.interactionSample = new Promise((resolve, reject) => {
		const frames = [];
		let input;
		let stateChanged = false;
		let ready;
		let frame;
		const controller = new AbortController();
		const timeout = setTimeout(() => {
			controller.abort();
			cancelAnimationFrame(frame);
			reject(
				new Error(
					input === undefined ? `No trusted ${type} on ${target}` : `No response matching ${result}`
				)
			);
		}, 4500);
		document.addEventListener(
			type,
			(event) => {
				if (!event.isTrusted || !event.target.closest(target)) return;
				input = event.timeStamp;
				performance.mark(inputMark, { startTime: input });
				controller.abort();
			},
			{ capture: true, passive: true, signal: controller.signal }
		);

		function record(timestamp) {
			const now = performance.now();
			frames.push({ timestamp, now });
			if (input !== undefined) {
				// Check the state before rendering and report from the following rAF, after
				// Chromium had a rendering opportunity. This also covers wheel events.
				if (stateChanged) ready ??= now - input;
				else stateChanged = matches();
				if (ready !== undefined && now - input >= sampleWindow) {
					clearTimeout(timeout);
					performance.mark(endMark);
					const gaps = frames
						.slice(1)
						.flatMap(({ timestamp, now }, index) =>
							now >= input ? [timestamp - frames[index].timestamp] : []
						);
					resolve({ input, ready, gaps });
					return;
				}
			}
			frame = requestAnimationFrame(record);
		}
		frame = requestAnimationFrame(record);
	});
}

function traceResults(trace, sample, type) {
	const start = trace.find(({ name }) => name === inputMark);
	const end = trace.find(({ name }) => name === endMark);
	if (!start || !end) throw new Error('Chromium trace is missing interaction markers');

	const events = trace.filter(({ pid, ts }) => pid === start.pid && ts >= start.ts && ts <= end.ts);
	const paint =
		trace.find(
			({ name, args, pid }) =>
				name === 'EventTiming' &&
				pid === start.pid &&
				args?.data?.type === type &&
				Math.abs(args.data.timeStamp - sample.input) < 1
		)?.args.data.duration ?? null;
	const frames = events.flatMap(({ name, args }) =>
		name === 'PipelineReporter' && args?.frame_reporter ? [args.frame_reporter] : []
	);
	const dropped = new Set(
		frames
			.filter(({ state }) => state === 'STATE_DROPPED')
			.map(({ frame_source, frame_sequence }) => `${frame_source}:${frame_sequence}`)
	);
	return { paint, dropped: frames.length ? dropped.size : null };
}

export async function measure(page, session, scenario, frameInterval) {
	const { kind, count, prepare, target, key, wheel, result, expectedCount, counted, verify } =
		scenario;
	await page.evaluate((props) => window.remountProfile(props), { kind, count });
	if (prepare) await page.locator(prepare).click();
	const control = page.locator(target).first();
	let point;
	if (key) {
		await control.focus();
	} else {
		await control.scrollIntoViewIfNeeded();
		const box = await control.boundingBox();
		if (!box) throw new Error(`Control is not visible: ${target}`);
		point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
		await page.mouse.move(point.x, point.y);
	}
	await page.evaluate(async () => {
		await new Promise(requestAnimationFrame);
		await Promise.allSettled(document.getAnimations().map((animation) => animation.finished));
		await new Promise(requestAnimationFrame);
	});

	const type = key ? 'keydown' : wheel ? 'wheel' : 'click';
	const trace = [];
	const collect = ({ value }) => trace.push(...value);
	await session.send('Tracing.start', {
		traceConfig: {
			includedCategories: [
				'blink.user_timing',
				'devtools.timeline',
				'disabled-by-default-devtools.timeline.frame'
			]
		}
	});
	session.on('Tracing.dataCollected', collect);
	let sample;
	let before;
	let after;
	try {
		await page.evaluate(observe, {
			target,
			type,
			result,
			expectedCount,
			sampleWindow,
			inputMark,
			endMark
		});
		await page.evaluate(() => new Promise(requestAnimationFrame));
		before = await metrics(session);
		if (key) await page.keyboard.press(key);
		else if (wheel) await page.mouse.wheel(0, wheel);
		else await page.mouse.click(point.x, point.y);
		sample = await page.evaluate(() => window.interactionSample);
		after = await metrics(session);
	} finally {
		const done = new Promise((resolve) => session.once('Tracing.tracingComplete', resolve));
		await session.send('Tracing.end');
		await done;
		session.off('Tracing.dataCollected', collect);
	}

	if (verify && !(await verify(page))) throw new Error('Interaction produced an unexpected result');
	const missed = sample.gaps.reduce(
		(sum, gap) => sum + Math.max(0, Math.round(gap / frameInterval) - 1),
		0
	);
	return {
		ready: sample.ready,
		...traceResults(trace, sample, type),
		missed,
		maxGap: Math.max(...sample.gaps),
		script: (after.ScriptDuration - before.ScriptDuration) * 1000,
		layout: after.LayoutCount - before.LayoutCount,
		style: after.RecalcStyleCount - before.RecalcStyleCount,
		render:
			(after.LayoutDuration -
				before.LayoutDuration +
				after.RecalcStyleDuration -
				before.RecalcStyleDuration) *
			1000,
		mounted: counted ? await page.locator(counted).count() : null
	};
}

function median(values) {
	const sorted = [...values].sort((a, b) => a - b);
	const middle = Math.floor(sorted.length / 2);
	return (sorted[middle] + sorted.at(-middle - 1)) / 2;
}

export function summarize(samples) {
	const values = (key) => samples.map((sample) => sample[key]).filter((value) => value !== null);
	const med = (key) => (values(key).length ? +median(values(key)).toFixed(1) : '–');
	const max = (key) => (values(key).length ? +Math.max(...values(key)).toFixed(1) : '–');
	return {
		'paint med / max ms': `${med('paint')} / ${max('paint')}`,
		'paint n': values('paint').length,
		'ready med / max ms': `${med('ready')} / ${max('ready')}`,
		'dropped frames':
			values('dropped').length === samples.length
				? values('dropped').reduce((total, count) => total + count, 0)
				: '–',
		'missed rAF': values('missed').reduce((total, count) => total + count, 0),
		'max rAF gap ms': max('maxGap'),
		'script ms': med('script'),
		'layout count': med('layout'),
		'style count': med('style'),
		'style + layout ms': med('render'),
		mounted: med('mounted')
	};
}

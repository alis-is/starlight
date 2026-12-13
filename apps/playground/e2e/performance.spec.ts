import { visit } from './visit';
import { expect, test, type Page } from '@playwright/test';

test.use({ reducedMotion: 'no-preference' });

test('virtual scrolling and bulk selection keep DOM work bounded', async ({ page }) => {
	await visit(page, '/data');

	const section = page.getByTestId('section-grid');
	await section.getByRole('button', { name: 'Show 10,000 people' }).click();
	const grid = section.getByRole('grid');
	await expect(grid).toHaveAttribute('aria-rowcount', '10001');
	const rowHeight = 44;
	await grid.evaluate((element, rowHeight) => (element.scrollTop = 5000 * rowHeight), rowHeight);
	await expect(grid.getByRole('gridcell', { name: 'Person 05001', exact: true })).toBeVisible();

	const samples = await grid.evaluate(async (element, rowHeight) => {
		const rowSelector = '[role="row"][aria-rowindex]:not([aria-rowindex="1"])';
		const rows = () => Array.from(element.querySelectorAll(`:scope > ${rowSelector}`));
		const lastIndex = () => Number(rows().at(-1)?.getAttribute('aria-rowindex'));
		const isRow = (node: Node) => node instanceof Element && node.matches(rowSelector);
		let inserted = 0;
		let removed = 0;
		const observer = new MutationObserver((records) => {
			for (const record of records) {
				inserted += Array.from(record.addedNodes).filter(isRow).length;
				removed += Array.from(record.removedNodes).filter(isRow).length;
			}
		});
		observer.observe(element, { childList: true });
		const samples = [];
		try {
			for (let step = 0; step < 12; step++) {
				inserted = 0;
				removed = 0;
				const expectedLastIndex = lastIndex() + 1;
				element.scrollTop += rowHeight;
				for (let frame = 0; frame < 10 && lastIndex() !== expectedLastIndex; frame++) {
					await new Promise(requestAnimationFrame);
				}
				samples.push({
					inserted,
					removed,
					mounted: rows().length,
					lastIndex: lastIndex(),
					expectedLastIndex
				});
			}
		} finally {
			observer.disconnect();
		}
		return samples;
	}, rowHeight);

	for (const [step, sample] of samples.entries()) {
		const label = `virtual scroll step ${step + 1}`;
		expect(sample.lastIndex, label).toBe(sample.expectedLastIndex);
		expect(sample.mounted, label).toBeLessThanOrEqual(20);
		// Moving one row should reuse the overlap between the old and new windows.
		expect(sample.inserted, label).toBeLessThanOrEqual(2);
		expect(sample.removed, label).toBeLessThanOrEqual(2);
	}

	const selection = await grid.evaluate(async (element) => {
		const rows = () => Array.from(element.querySelectorAll(':scope > [aria-selected]'));
		const before = rows();
		element.querySelector<HTMLInputElement>('[aria-label="Select all rows"]')!.click();
		await new Promise(requestAnimationFrame);
		const after = rows();
		return {
			sameRows: before.length === after.length && before.every((row, i) => row === after[i]),
			allSelected: after.every((row) => row.getAttribute('aria-selected') === 'true')
		};
	});
	await expect(section.getByRole('status')).toHaveText('10000 selected');
	expect(selection).toEqual({ sameRows: true, allSelected: true });
});

async function largeList(page: Page) {
	await visit(page, '/data');

	const section = page.getByTestId('section-list');
	const draft = section.getByRole('textbox', { name: 'New item' });
	await draft.evaluate((input: HTMLInputElement) => {
		for (let i = 0; i < 120; i++) {
			input.value = `${i % 2 === 0 ? 'Keep' : 'Discard'} ${i}`;
			input.dispatchEvent(new Event('input', { bubbles: true }));
			input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
		}
	});
	await expect(section.getByRole('listitem')).toHaveCount(123);
	return section;
}

test('offscreen list removals keep the next action visible at large text sizes', async ({
	page
}) => {
	const section = await largeList(page);
	const list = section.getByRole('list');
	await list.evaluate((element) => {
		document.documentElement.style.fontSize = '24px';
		element.dir = 'rtl';
		element.style.maxHeight = '12rem';
		element.style.setProperty('--list-item-padding', '1rem .75rem');
		element.style.setProperty('--list-item-gap', '5px');
	});

	const remove = list.locator('li').filter({ hasText: 'Keep 112' }).getByRole('button');
	await remove.focus();
	await expect(remove).toBeInViewport();
	await page.keyboard.press('Enter');
	const next = list.locator('li').filter({ hasText: 'Discard 113' }).getByRole('button');
	await expect(next).toBeFocused();
	await expect(remove).toHaveCount(0);
	await expect(next).toBeInViewport({ ratio: 1 });
	await expect(next).toHaveAccessibleDescription('Discard 113');
});

test('filtering a large list retains matching nodes without animating every exit', async ({
	page
}) => {
	const section = await largeList(page);

	const filtered = await section.evaluate(async (element) => {
		// Keep any accidentally started exit animations observable under load.
		element.style.setProperty('--sl-duration', '10s');
		const rows = () => Array.from(element.querySelectorAll('li'));
		const kept = rows().filter((row) => row.textContent?.includes('Keep '));
		const search = element.querySelector<HTMLInputElement>('input[type="search"]')!;
		search.value = 'Keep';
		search.dispatchEvent(new Event('input', { bubbles: true }));
		await new Promise(requestAnimationFrame);
		const after = rows();
		return {
			mounted: after.length,
			sameRows: kept.length === after.length && kept.every((row, i) => row === after[i]),
			activeRowAnimations: after.flatMap((row) => row.getAnimations()).length
		};
	});
	expect(filtered).toEqual({ mounted: 60, sameRows: true, activeRowAnimations: 0 });

	const search = section.getByRole('searchbox', { name: 'Search list' });
	await search.fill('Missing');
	await expect(section.getByRole('status')).toContainText('No matches');
	// A ten-second motion token exposes any exit transition retaining the old list.
	await expect(section.locator('li')).toHaveCount(0);
	await search.clear();
	await expect(section.getByRole('listitem')).toHaveCount(123);
	await expect(search).toBeFocused();

	const isolatedRemoval = await section.evaluate(async (element) => {
		const row = element.querySelector('li')!;
		row.querySelector('button')!.click();
		await new Promise(requestAnimationFrame);
		const exit = row
			.getAnimations()
			.find((animation) => Number(animation.effect?.getTiming().duration) > 0);
		exit?.finish();
		return Boolean(exit) && row.inert;
	});
	expect(isolatedRemoval).toBe(true);
	await expect(section.getByRole('listitem')).toHaveCount(122);
});

test('scrolling a remote directory reuses overlapping options and keeps the active item mounted', async ({
	page
}) => {
	await visit(page, '/examples?example=AsyncSelect&preview=1');
	await page.getByRole('button', { name: 'Projects Choose projects' }).press('ArrowDown');
	const list = page.getByRole('listbox');
	await expect(list.getByRole('option', { name: 'Atlas Web' })).toHaveAttribute(
		'aria-setsize',
		'2004'
	);
	const result = await list.evaluate(async (node) => {
		const active = document.getElementById(
			document.querySelector('[aria-activedescendant]')!.getAttribute('aria-activedescendant')!
		);
		const items = () => Array.from(node.querySelectorAll('[role=option]'));
		const step = node.querySelector<HTMLElement>('.virtual-measure')!.offsetHeight;
		const scroll = async (position: number) => {
			node.scrollTop = position;
			await new Promise(requestAnimationFrame);
			await new Promise(requestAnimationFrame);
		};
		// WebKit can deliver the first large scroll after the next two animation frames.
		// Measure overlap only once the destination window has actually mounted.
		await scroll(step * 1000);
		for (let frame = 0; frame < 20 && !node.querySelector('[aria-posinset="1000"]'); frame++)
			await new Promise(requestAnimationFrame);
		if (!node.querySelector('[aria-posinset="1000"]')) throw new Error('Directory did not scroll');
		let rows = items();
		let maxMounted = rows.length;
		let maxAdded = 0;
		let activeRetained = !!active;
		for (let i = 1; i <= 8; i++) {
			await scroll(step * (1000 + i));
			const next = items();
			maxMounted = Math.max(maxMounted, next.length);
			maxAdded = Math.max(maxAdded, next.filter((item) => !rows.includes(item)).length);
			activeRetained &&= node.contains(active);
			rows = next;
		}
		return {
			maxMounted,
			maxAdded,
			activeRetained,
			last: Number(rows.at(-1)?.getAttribute('aria-posinset'))
		};
	});
	expect(result.last).toBeGreaterThan(1008);
	expect(result.activeRetained).toBe(true);
	expect(result.maxMounted).toBeLessThan(32);
	expect(result.maxAdded).toBeLessThanOrEqual(2);
	await page.keyboard.press('Escape');
	await expect(page.locator('.virtual-content')).toHaveCount(0);
});

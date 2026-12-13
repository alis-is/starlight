import { visit } from './visit';
import { expect, test } from '@playwright/test';

test('filtering closes the gap without moving the sticky header or misaligning columns', async ({
	page
}) => {
	await visit(page, '/data#grid');
	const section = page.getByTestId('section-grid');
	await expect(section.getByRole('grid')).toBeVisible();
	const frame = await section.evaluate(async (section) => {
		section.style.setProperty('--sl-duration', '1s');
		const input = section.querySelector<HTMLInputElement>('input')!;
		const grid = section.querySelector<HTMLElement>('[role="grid"]')!;
		const [header, , , removed, survivor] = grid.querySelectorAll<HTMLElement>('[role="row"]');
		const height = removed.offsetHeight;
		const relativeTop = () =>
			survivor.getBoundingClientRect().top - grid.getBoundingClientRect().top + grid.scrollTop;
		const survivorTop = relativeTop();
		input.value = 'n';
		input.dispatchEvent(new Event('input', { bubbles: true }));

		let animation: Animation | undefined;
		for (let i = 0; i < 10 && !animation; i++) {
			await new Promise(requestAnimationFrame);
			animation = removed.getAnimations().find((a) => Number(a.effect?.getTiming().duration) > 0);
		}
		if (!animation) throw new Error('Missing grid row exit transition');
		animation.pause();
		animation.currentTime = Number(animation.effect!.getTiming().duration) / 2;
		grid.scrollTop = grid.scrollHeight;
		const frame = {
			inert: removed.inert,
			height: removed.offsetHeight / height,
			gap: (survivorTop - relativeTop()) / height,
			scrolled: grid.scrollTop,
			headerOffset: header.getBoundingClientRect().top - grid.getBoundingClientRect().top,
			columnOffset: Math.abs(
				header.children[1].getBoundingClientRect().left -
					survivor.children[1].getBoundingClientRect().left
			)
		};
		animation.finish();
		return frame;
	});
	expect(frame.inert).toBe(true);
	expect(frame.height).toBeGreaterThan(0);
	expect(frame.height).toBeLessThan(1);
	expect(frame.gap).toBeGreaterThan(0);
	expect(frame.gap).toBeLessThan(1);
	expect(frame.scrolled).toBeGreaterThan(0);
	expect(Math.abs(frame.headerOffset)).toBeLessThan(1);
	expect(frame.columnOffset).toBeLessThan(1);
	await expect(section.getByRole('row')).toHaveCount(4);
	await expect(section.getByText('Grace Hopper')).toHaveCount(0);
});

test('selection animates and stays with the same row through a rapid empty-state reversal', async ({
	page
}) => {
	await visit(page, '/data#grid');
	const section = page.getByTestId('section-grid');
	await expect(section.getByRole('grid')).toBeVisible();
	const frame = await section.evaluate(async (section) => {
		section.style.setProperty('--sl-duration', '1s');
		const filter = section.querySelector<HTMLInputElement>('input')!;
		const row = section.querySelector<HTMLElement>('.body')!;
		const checkbox = row.querySelector<HTMLInputElement>('input')!;
		checkbox.click();
		await new Promise(requestAnimationFrame);
		const rail = row
			.getAnimations({ subtree: true })
			.find((a) => a instanceof CSSTransition && a.transitionProperty === 'scale');
		rail?.finish();

		filter.value = 'missing';
		filter.dispatchEvent(new Event('input', { bubbles: true }));
		let empty: HTMLElement | null = null;
		let animation: Animation | undefined;
		for (let i = 0; i < 10 && !animation; i++) {
			await new Promise(requestAnimationFrame);
			empty = section.querySelector<HTMLElement>('.no-data')?.parentElement ?? null;
			animation = empty?.getAnimations().find((a) => Number(a.effect?.getTiming().duration) > 0);
		}
		if (!animation || !empty) throw new Error('Missing empty state entrance transition');
		animation.pause();
		animation.currentTime = Number(animation.effect!.getTiming().duration) / 2;
		const opacity = Number(getComputedStyle(empty).opacity);
		filter.value = 'Ada';
		filter.dispatchEvent(new Event('input', { bubbles: true }));
		await new Promise(requestAnimationFrame);
		return {
			rail: Boolean(rail),
			opacity,
			emptyInert: empty.inert,
			retained: row === section.querySelector('.body:not([inert])'),
			selected: checkbox.checked
		};
	});
	expect(frame.rail).toBe(true);
	expect(frame.opacity).toBeGreaterThan(0);
	expect(frame.opacity).toBeLessThan(1);
	expect(frame.emptyInert).toBe(true);
	expect(frame.retained).toBe(true);
	expect(frame.selected).toBe(true);
	await expect(section.getByRole('row', { selected: true })).toContainText('Ada Lovelace');
	await expect(section.getByText('No matches')).toHaveCount(0);
	await expect(section.getByRole('row')).toHaveCount(2);
});

test('reduced motion and zero duration both apply a filter immediately', async ({ page }) => {
	for (const reduced of [true, false]) {
		await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
		await visit(page, '/data#grid');
		const section = page.getByTestId('section-grid');
		await expect(section.getByRole('grid')).toBeVisible();
		const result = await section.evaluate(async (section, reduced) => {
			section.style.setProperty('--sl-duration', reduced ? '1s' : '0s');
			const input = section.querySelector<HTMLInputElement>('input')!;
			input.value = 'missing';
			input.dispatchEvent(new Event('input', { bubbles: true }));
			await new Promise(requestAnimationFrame);
			const empty = section.querySelector<HTMLElement>('.no-data')?.parentElement;
			return {
				remainingRows: section.querySelectorAll('.body').length,
				emptyOpacity: empty && Number(getComputedStyle(empty).opacity),
				emptyMotion: empty?.getAnimations().length
			};
		}, reduced);
		expect(result).toEqual({ remainingRows: 0, emptyOpacity: 1, emptyMotion: 0 });
	}
});

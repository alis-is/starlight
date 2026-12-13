import { expect, test } from '@playwright/test';
import axe from 'axe-core';
import { examples, preview } from './previews';

test.use({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, timezoneId: 'UTC' });
for (const name of examples) {
	test('accessible ' + name, async ({ page }) => {
		const component = await preview(page, name);
		await expect(component).toBeVisible();
		await page.addScriptTag({ content: axe.source });
		const violations = await page.evaluate(async () => {
			const results = await (window as Window & { axe: typeof axe }).axe.run(document, {
				runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }
			});
			return results.violations.map(({ id, nodes }) => [
				id,
				nodes.map((node) => [node.target, node.failureSummary])
			]);
		});
		expect(violations).toEqual([]);
	});
}

import type { Page } from '@playwright/test';

// The prerendered controls are visible before Svelte attaches their event handlers.
export async function visit(page: Page, path: string) {
	await page.goto(path);
	await hydrated(page);
}

export async function hydrated(page: Page) {
	await page.locator('.app-layout[data-ready]').waitFor({ state: 'attached' });
}

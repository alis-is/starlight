import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';

// Resolve the hashed URLs from the build that Playwright is serving.
export function watchChunks(page: Page) {
	const manifest = JSON.parse(
		readFileSync(
			new URL('../.svelte-kit/output/client/.vite/manifest.json', import.meta.url),
			'utf8'
		)
	) as Record<string, { file: string }>;
	const requested: string[] = [];
	page.on('request', (request) => requested.push(new URL(request.url()).pathname));
	return (id: string) => {
		const { file } = manifest[id];
		return { file, count: () => requested.filter((path) => path.endsWith('/' + file)).length };
	};
}

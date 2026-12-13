import { defineConfig, devices } from '@playwright/test';

// Build + preview the static site, then run the e2e suite against it.
export default defineConfig({
	testDir: './e2e',
	snapshotPathTemplate: '{testDir}/{testFilePath}-snapshots/{arg}{ext}',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
	use: {
		baseURL: 'http://localhost:4173',
		trace: 'on-first-retry'
	},
	webServer: {
		command: 'pnpm build && pnpm preview --port 4173',
		port: 4173,
		reuseExistingServer: !process.env.CI,
		timeout: 120_000
	},
	projects: [
		{ name: 'chromium', use: devices['Desktop Chrome'] },
		{
			name: 'firefox',
			testIgnore: ['**/visual.spec.ts', '**/accessibility.spec.ts'],
			use: devices['Desktop Firefox']
		},
		{
			name: 'webkit',
			testIgnore: ['**/visual.spec.ts', '**/accessibility.spec.ts'],
			use: devices['Desktop Safari']
		}
	]
});

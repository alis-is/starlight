import { fileURLToPath } from 'node:url';
import { svelte, vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { build } from 'vite';

export async function buildProfile(entry, plugins = []) {
	const bundle = await build({
		root: fileURLToPath(new URL('../', import.meta.url)),
		configFile: false,
		logLevel: 'error',
		plugins: [...plugins, svelte({ configFile: false, preprocess: vitePreprocess() })],
		build: { write: false, lib: { entry, name: 'StarlightProfile', formats: ['iife'] } }
	});
	const output = bundle[0].output;
	return {
		script: output.find(({ type }) => type === 'chunk').code,
		style: output.find(({ fileName }) => fileName.endsWith('.css')).source
	};
}

export async function loadProfile(page, { script, style }) {
	await page.goto('about:blank');
	await page.addStyleTag({ content: style });
	await page.addScriptTag({ content: script });
}

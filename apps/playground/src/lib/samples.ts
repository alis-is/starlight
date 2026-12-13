import type { Component } from 'svelte';

// Keep sample styles out of the prerendered pages. Vite loads each sample's
// CSS with its module when the preview is actually requested.
const previews = !import.meta.env.SSR
	? import.meta.glob<Component>('./samples/*.svelte', { import: 'default' })
	: {};

export function loadPreview(name: string): Promise<Component> {
	return previews[`./samples/${name}.svelte`]();
}

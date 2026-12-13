<script lang="ts">
	import { resolve } from '$app/paths';
	import { getContext } from 'svelte';
	import type { Theme } from './theme.ts';

	interface Props {
		name: string;
		width: number;
		css: string;
		density: string;
		properties?: object;
		revision: number;
		selectedTheme?: Theme;
		rate: number;
		position?: string;
	}

	let { name, width, css, density, properties, revision, selectedTheme, rate, position }: Props =
		$props();
	const theme = getContext<() => Theme>('playground-theme');
	let frame: HTMLIFrameElement;
	let available = $state(0);
	const size = $derived(width || available || 375);
	const scale = $derived(Math.min(1, Math.max(0.55, available / size)));
	let ready = $state(false);

	function loaded(event: MessageEvent) {
		if (
			event.origin === location.origin &&
			event.source === frame.contentWindow &&
			event.data === 'preview-ready'
		)
			ready = true;
	}

	// Resize the same browsing context so device changes retain interactive state.
	$effect(() => {
		if (!ready) return;
		frame.contentWindow?.postMessage(
			{
				type: 'preview-settings',
				name,
				css,
				density,
				theme: selectedTheme ?? theme(),
				rate,
				properties: $state.snapshot(properties),
				revision
			},
			location.origin
		);
	});
</script>

<svelte:window onmessage={loaded} />
<div class="viewport" bind:clientWidth={available}>
	<div class="screen" style:width={size * scale + 'px'}>
		<iframe
			bind:this={frame}
			title={(position ? position + ' ' : '') + name + ' preview'}
			src={resolve(`/examples?example=${name}&preview=1`)}
			style:width={size + 'px'}
			style:height={100 / scale + '%'}
			style:transform={'scale(' + scale + ')'}
		></iframe>
	</div>
</div>

<style lang="sass">
.viewport
	width: 100%
	overflow: auto
	background: var(--box-background-color)
	border-radius: var(--border-radius)

.screen
	height: clamp(18rem, 55dvh, 32rem)
	margin: auto
	overflow: clip

iframe
	display: block
	transform-origin: top left
	border: none
</style>

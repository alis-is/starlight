<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { getLocale } from '../internal/locale.ts';

	interface Props {
		children: Snippet;
		/** Axes on which content can scroll. */
		orientation?: 'vertical' | 'horizontal' | 'both';
		/** Accessible name of the scrollable region. */
		label?: string;
		class?: HTMLAttributes<HTMLDivElement>['class'];
		/** Set a block or inline size to constrain the viewport. */
		style?: string;
	}

	let { children, orientation = 'vertical', label, class: klass, style }: Props = $props();
	const i18n = getLocale();

	let viewport: HTMLDivElement;
	let content: HTMLDivElement;
	let blockStart = $state(false);
	let blockEnd = $state(false);
	let inlineStart = $state(false);
	let inlineEnd = $state(false);

	function measure() {
		const blockMax = viewport.scrollHeight - viewport.clientHeight;
		const inlineMax = viewport.scrollWidth - viewport.clientWidth;
		const rtl = getComputedStyle(viewport).direction === 'rtl';
		const inlineOffset = rtl ? -viewport.scrollLeft : viewport.scrollLeft;
		const blockOverflow = orientation !== 'horizontal' && viewport.clientHeight > 0;
		const inlineOverflow = orientation !== 'vertical' && viewport.clientWidth > 0;

		// Scroll offsets can be fractional even though the dimensions are rounded.
		const tolerance = 0.5;
		blockStart = blockOverflow && blockMax > tolerance && viewport.scrollTop > tolerance;
		blockEnd = blockOverflow && blockMax - viewport.scrollTop > tolerance;
		inlineStart = inlineOverflow && inlineMax > tolerance && inlineOffset > tolerance;
		inlineEnd = inlineOverflow && inlineMax - inlineOffset > tolerance;
	}

	$effect(() => {
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(viewport);
		observer.observe(content);
		return () => observer.disconnect();
	});
</script>

<div class={['sl-scroll-area', klass]} {style}>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex (Overflowing regions need a focus stop for keyboard scrolling.) -->
	<div
		class="viewport"
		class:horizontal={orientation !== 'vertical'}
		class:vertical={orientation !== 'horizontal'}
		role="region"
		aria-label={label ?? i18n.text('Scrollable content')}
		tabindex={blockStart || blockEnd || inlineStart || inlineEnd ? 0 : -1}
		bind:this={viewport}
		onscroll={measure}
	>
		<div class="content" bind:this={content}>
			{@render children()}
		</div>
	</div>
	<div class="edge block-start" class:visible={blockStart} aria-hidden="true"></div>
	<div class="edge block-end" class:visible={blockEnd} aria-hidden="true"></div>
	<div class="edge inline-start" class:visible={inlineStart} aria-hidden="true"></div>
	<div class="edge inline-end" class:visible={inlineEnd} aria-hidden="true"></div>
</div>

<style lang="sass">
.sl-scroll-area
	position: relative
	box-sizing: border-box
	display: grid
	grid-template: minmax(0, 1fr) / minmax(0, 1fr)
	min-inline-size: 0
	min-block-size: 0
	overflow: clip
	--_shade: var(--scroll-area-edge-color, color-mix(in srgb, var(--text-color, currentColor) 18%, transparent))

.viewport
	overflow: hidden
	border-radius: inherit
	scrollbar-width: thin
	scrollbar-color: var(--hint-color, currentColor) transparent

	&.horizontal
		overflow-x: auto

	&.vertical
		overflow-y: auto

	&:focus-visible
		outline: var(--sl-focus-ring, 2px solid currentColor)
		outline-offset: -2px

.content
	display: flow-root

.horizontal .content
	inline-size: fit-content
	min-inline-size: 100%

.edge
	position: absolute
	z-index: 1
	pointer-events: none
	opacity: 0

	&.visible
		opacity: 1

	@media (prefers-reduced-motion: no-preference)
		transition: opacity var(--sl-duration, 150ms) var(--sl-ease, ease-out)

	@media (forced-colors: active)
		display: none

.block-start, .block-end
	inset-inline: 0
	block-size: .5rem

.block-start
	inset-block-start: 0
	background: linear-gradient(to bottom, var(--_shade), transparent)

.block-end
	inset-block-end: 0
	background: linear-gradient(to top, var(--_shade), transparent)

.inline-start, .inline-end
	inset-block: 0
	inline-size: 1rem
	background: linear-gradient(to right, transparent, var(--_shade), transparent)

.inline-start
	inset-inline-start: -.5rem

.inline-end
	inset-inline-end: -.5rem
</style>

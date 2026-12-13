<script lang="ts">
	import { scrollable } from '../internal/scrollable.ts';
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { getLocale } from '../internal/locale.ts';
	import { numberFormat } from '../internal/intl.ts';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		first: Snippet;
		second: Snippet;
		/** Horizontal places the panes side by side. Give a vertical split a block size to resize stacked panes. */
		orientation?: 'horizontal' | 'vertical';
		/** Bindable percentage of the available space occupied by the first pane. */
		size?: number;
		/** Smallest percentage for the first pane. */
		min?: number;
		/** Largest percentage for the first pane. */
		max?: number;
		/** Arrow-key increment in percentage points. */
		step?: number;
		/** Accessible name for the separator. */
		label?: string;
		/** Runs when pointer or keyboard input changes the size. */
		onsizechange?: (size: number) => void;
	}

	let {
		first,
		second,
		orientation = 'horizontal',
		size = $bindable(40),
		min = 10,
		max = 90,
		step = 1,
		label,
		onsizechange,
		class: klass,
		style,
		...rest
	}: Props = $props();

	const firstId = $props.id();
	const i18n = getLocale();
	const percentage = $derived(
		numberFormat(i18n.locale, { style: 'percent', maximumFractionDigits: 2 })
	);
	const vertical = $derived(orientation === 'vertical');
	const lower = $derived(clamp(Number.isFinite(min) ? min : 10, 0, 100));
	const upper = $derived(clamp(Number.isFinite(max) ? max : 90, lower, 100));
	const current = $derived(clamp(Number.isFinite(size) ? size : 40, lower, upper));

	let handle: HTMLDivElement;
	let firstPane: HTMLDivElement;
	let secondPane: HTMLDivElement;
	let drag = $state<{
		id: number;
		axis: 'clientX' | 'clientY';
		direction: number;
		position: number;
		size: number;
		available: number;
	}>();

	function clamp(value: number, min: number, max: number) {
		return Math.min(max, Math.max(min, value));
	}

	function resize(value: number) {
		const next = clamp(value, lower, upper);
		if (next === current) return;
		size = next;
		onsizechange?.(next);
	}

	function rtl() {
		return getComputedStyle(handle).direction === 'rtl';
	}

	function start(event: PointerEvent) {
		if (!event.isPrimary || event.button !== 0 || lower === upper) return;
		const dimension = vertical ? 'height' : 'width';
		const available =
			firstPane.getBoundingClientRect()[dimension] + secondPane.getBoundingClientRect()[dimension];
		if (!available) return;
		const axis = vertical ? 'clientY' : 'clientX';
		event.preventDefault();
		handle.focus({ preventScroll: true });
		handle.setPointerCapture(event.pointerId);
		drag = {
			id: event.pointerId,
			axis,
			direction: !vertical && rtl() ? -1 : 1,
			position: event[axis],
			size: current,
			available
		};
	}

	function move(event: PointerEvent) {
		if (drag?.id !== event.pointerId) return;
		const delta = (((event[drag.axis] - drag.position) * drag.direction) / drag.available) * 100;
		resize(Math.round((drag.size + delta) * 100) / 100);
	}

	function stop(event: PointerEvent) {
		if (drag?.id === event.pointerId) drag = undefined;
	}

	function keydown(event: KeyboardEvent) {
		if (event.altKey || event.ctrlKey || event.metaKey || lower === upper) return;
		const increment = Number.isFinite(step) && step > 0 ? step : 1;
		const reversed = !vertical && rtl();
		const larger = vertical ? 'ArrowDown' : reversed ? 'ArrowLeft' : 'ArrowRight';
		const smaller = vertical ? 'ArrowUp' : reversed ? 'ArrowRight' : 'ArrowLeft';

		if (event.key === 'Home') resize(lower);
		else if (event.key === 'End') resize(upper);
		else if (event.key === larger || event.key === smaller) {
			const next = current + (event.key === larger ? increment : -increment);
			resize(Number(next.toPrecision(12)));
		} else return;
		event.preventDefault();
	}
</script>

<div
	{...rest}
	class={['sl-split-pane', klass]}
	class:vertical
	class:dragging={drag !== undefined}
	{style}
	style:--_first={`${current}fr`}
	style:--_second={`${100 - current}fr`}
>
	<div class="pane" use:scrollable={true} id={firstId} bind:this={firstPane}>
		{@render first()}
	</div>
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_no_noninteractive_tabindex (A focusable separator exposes window splitter controls.) -->
	<div
		class="handle"
		bind:this={handle}
		role="separator"
		tabindex={lower === upper ? undefined : 0}
		aria-disabled={lower === upper || undefined}
		aria-label={label ?? i18n.text('Resize panes')}
		aria-orientation={vertical ? 'horizontal' : 'vertical'}
		aria-controls={firstId}
		aria-valuemin={lower}
		aria-valuemax={upper}
		aria-valuenow={current}
		aria-valuetext={percentage.format(current / 100)}
		onkeydown={keydown}
		onpointerdown={start}
		onpointermove={move}
		onpointerup={stop}
		onpointercancel={stop}
		onlostpointercapture={stop}
	></div>
	<div class="pane" use:scrollable={true} bind:this={secondPane}>
		{@render second()}
	</div>
</div>

<style lang="sass">
.sl-split-pane
	--_track: var(--split-pane-handle-size, 1.5rem)
	box-sizing: border-box
	display: grid
	grid-template-columns: minmax(0, var(--_first)) var(--_track) minmax(0, var(--_second))
	grid-template-rows: minmax(0, 1fr)
	min-inline-size: 0
	min-block-size: 0

	&.vertical
		grid-template-columns: minmax(0, 1fr)
		grid-template-rows: minmax(0, var(--_first)) var(--_track) minmax(0, var(--_second))

	&.dragging
		user-select: none

	@media (pointer: coarse)
		--_track: var(--split-pane-handle-size, var(--sl-touch-target, 2.75rem))

.pane
	min-inline-size: 0
	min-block-size: 0
	overflow: auto

	&:focus-visible
		outline: var(--sl-focus-ring)
		outline-offset: -2px

.handle
	position: relative
	display: grid
	place-items: center
	touch-action: none
	user-select: none
	cursor: col-resize
	color: var(--hint-color, currentColor)

	&::before, &::after
		content: ""
		grid-area: 1 / 1

	&::before
		block-size: 100%
		border-inline-start: 1px solid var(--sl-border, var(--frost-border-color, currentColor))

	&::after
		block-size: 1.5rem
		max-block-size: 70%
		border-inline-start: 3px solid currentColor
		border-radius: 999px

	&:hover, &:focus-visible, .dragging &
		color: var(--accent, currentColor)

	&:focus-visible
		outline: var(--sl-focus-ring, 2px solid currentColor)
		outline-offset: -2px
		border-radius: 4px

	&[aria-disabled]
		cursor: default

	@media (prefers-reduced-motion: no-preference)
		transition: color var(--sl-duration, 150ms) var(--sl-ease, ease-out)

	@media (forced-colors: active)
		color: ButtonText

		&:focus-visible, .dragging &
			color: Highlight
			outline-color: Highlight

.vertical .handle
	cursor: row-resize

	&[aria-disabled]
		cursor: default

	&::before
		inline-size: 100%
		block-size: auto
		border-inline-start: none
		border-block-start: 1px solid var(--sl-border, var(--frost-border-color, currentColor))

	&::after
		inline-size: 1.5rem
		max-inline-size: 70%
		block-size: auto
		border-inline-start: none
		border-block-start: 3px solid currentColor
</style>

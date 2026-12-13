<script lang="ts">
	import { getLocale } from './locale.ts';

	let {
		label,
		maximum = 1000,
		onresize,
		onresizeend
	}: {
		label: string;
		maximum?: number;
		onresize: (width?: number, dragging?: boolean) => void;
		onresizeend: () => void;
	} = $props();
	const i18n = getLocale();
	const description = $derived(i18n.text('Resize {label} column', { label }));

	let handle: HTMLDivElement;
	let width = $state(0);
	let dragging: { id: number; x: number; lastX: number; width: number; rtl: boolean } | undefined;
	const minimum = 64;

	function measure() {
		width = handle.parentElement!.offsetWidth;
	}

	$effect(() => {
		const observer = new ResizeObserver(measure);
		observer.observe(handle.parentElement!);
		return () => observer.disconnect();
	});

	function resize(next: number, duringDrag = false) {
		onresize(
			Math.min(Math.max(maximum, width), Math.max(Math.min(minimum, width), Math.round(next))),
			duringDrag
		);
	}

	function rtl() {
		return getComputedStyle(handle).direction === 'rtl';
	}

	function start(event: PointerEvent) {
		if (!event.isPrimary || event.button !== 0) return;
		event.preventDefault();
		measure();
		dragging = { id: event.pointerId, x: event.clientX, lastX: event.clientX, width, rtl: rtl() };
		handle.setPointerCapture(event.pointerId);
	}

	function move(event: PointerEvent) {
		if (dragging?.id !== event.pointerId || event.clientX === dragging.lastX) return;
		dragging.lastX = event.clientX;
		const delta = (event.clientX - dragging.x) * (dragging.rtl ? -1 : 1);
		resize(dragging.width + delta, true);
	}

	function stop(event: PointerEvent) {
		if (dragging?.id !== event.pointerId) return;
		dragging = undefined;
		onresizeend();
	}

	function keydown(event: KeyboardEvent) {
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		switch (event.key) {
			case 'ArrowLeft':
			case 'ArrowRight': {
				measure();
				const wider = (event.key === 'ArrowRight') !== rtl();
				const step = event.shiftKey ? 40 : 10;
				resize(width + (wider ? step : -step));
				break;
			}
			case 'Home':
				onresize();
				break;
			case 'Escape':
			case 'Enter':
			case 'F2': {
				const header = handle.parentElement!;
				(header.querySelector<HTMLElement>('[data-grid-control]') ?? header).focus({
					preventScroll: true
				});
				break;
			}
			default:
				return;
		}
		event.preventDefault();
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (A focusable ARIA separator implements the window splitter keyboard pattern.) -->
<div
	bind:this={handle}
	class="resize-handle"
	role="separator"
	aria-orientation="vertical"
	aria-label={description}
	aria-valuemin={Math.min(width, minimum)}
	aria-valuemax={Math.max(width, maximum)}
	aria-valuenow={width}
	aria-valuetext={i18n.text('{width} pixels', { width })}
	aria-keyshortcuts="ArrowLeft ArrowRight Shift+ArrowLeft Shift+ArrowRight Home Escape Enter F2"
	title={description}
	tabindex="-1"
	onpointerdown={start}
	onpointermove={move}
	onpointerup={stop}
	onpointercancel={stop}
	onlostpointercapture={stop}
	ondblclick={() => onresize()}
	onkeydown={keydown}
></div>

<style lang="sass">
.resize-handle
	position: relative
	display: grid
	place-items: center
	cursor: col-resize
	user-select: none
	touch-action: pan-y pinch-zoom
	color: var(--hint-color, currentColor)

	&::after
		content: ""
		block-size: 55%
		border-inline-start: 2px solid currentColor
		border-radius: 2px
		pointer-events: none

	&:hover, &:focus-visible
		color: var(--accent, currentColor)

	&:focus-visible
		outline: var(--sl-focus-ring, 2px solid var(--accent))
		outline-offset: -2px

	@media (forced-colors: active)
		color: ButtonText

		&:focus-visible
			color: Highlight
			outline-color: Highlight
</style>

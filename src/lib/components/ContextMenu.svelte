<script lang="ts">
	import { onDestroy, type Snippet } from 'svelte';
	import Popover from './Popover.svelte';
	import Icon from './Icon.svelte';
	import type { MenuItem } from '../types.ts';
	import { getLocale } from '../internal/locale.ts';

	interface Props {
		items: MenuItem[];
		label?: string;
		children: Snippet;
		disabled?: boolean;
		onselect?: (item: MenuItem) => void;
		class?: string;
	}
	const i18n = getLocale();
	let {
		items,
		label = i18n.text('Actions'),
		children,
		disabled = false,
		onselect,
		class: klass = ''
	}: Props = $props();
	let target = $state<HTMLDivElement>();
	let open = $state(false);
	let point = $state<{ x: number; y: number }>();
	let start: { x: number; y: number; id: number } | undefined;
	let timer: ReturnType<typeof setTimeout>;
	const options = $derived(items.filter((item) => !item.hidden));
	const first = $derived(options.findIndex((option) => !option.disabled));
	const available = $derived(!disabled && !!options.length);
	let held = false;
	function cancel() {
		clearTimeout(timer);
		start = undefined;
	}
	onDestroy(cancel);
	function show(x: number, y: number) {
		cancel();
		if (!available) return;
		point = { x, y };
		open = true;
	}
	function context(event: MouseEvent) {
		if (!available) return;
		event.preventDefault();
		if (!event.clientX && !event.clientY) fromKeyboard();
		else show(event.clientX, event.clientY);
	}
	function fromKeyboard() {
		if (!target) return;
		const rect = target.getBoundingClientRect();
		show(rect.left, rect.bottom);
	}
	function triggerKey(event: KeyboardEvent) {
		if (!available || event.isComposing) return;
		if (
			event.key === 'ContextMenu' ||
			(event.shiftKey && event.key === 'F10') ||
			(event.target === target && (event.key === 'Enter' || event.key === ' '))
		) {
			event.preventDefault();
			fromKeyboard();
		}
	}
	function press(event: PointerEvent) {
		cancel();
		held = false;
		if (event.pointerType === 'mouse' || !event.isPrimary || !available) return;
		start = { x: event.clientX, y: event.clientY, id: event.pointerId };
		timer = setTimeout(() => {
			held = true;
			show(event.clientX, event.clientY);
		}, 500);
	}
	function move(event: PointerEvent) {
		if (
			start?.id === event.pointerId &&
			Math.hypot(start.x - event.clientX, start.y - event.clientY) > 9
		)
			cancel();
	}

	function keys(event: KeyboardEvent) {
		if (event.isComposing) return;
		const node = event.currentTarget as HTMLElement;
		const actions = [...node.querySelectorAll('button:enabled')] as HTMLButtonElement[];
		const index = actions.indexOf(document.activeElement as HTMLButtonElement);
		if (!actions.length) return;
		let next;
		switch (event.key) {
			case 'Home':
				next = 0;
				break;
			case 'End':
				next = actions.length - 1;
				break;
			case 'ArrowDown':
				next = (index + 1) % actions.length;
				break;
			case 'ArrowUp':
				next = (index - 1 + actions.length) % actions.length;
				break;
			default:
				return;
		}
		event.preventDefault();
		actions[next].focus();
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (A keyboard-accessible target also allows arbitrary interactive descendants.) -->
<div
	class="sl-context-target {klass}"
	bind:this={target}
	role="group"
	aria-label={label}
	tabindex={available ? 0 : undefined}
	aria-keyshortcuts="Shift+F10"
	oncontextmenu={context}
	onkeydown={triggerKey}
	onpointerdown={press}
	onpointermove={move}
	onpointerup={cancel}
	onpointerleave={cancel}
	onpointercancel={cancel}
	onclickcapture={(event) => {
		if (held) {
			event.preventDefault();
			event.stopPropagation();
			held = false;
		}
	}}
>
	{@render children()}
</div>
<Popover
	anchor={target}
	{label}
	bind:open
	{point}
	gap={0}
	role="menu"
	style="--popover-padding: .3125rem"
>
	<div class="actions" role="presentation" onkeydown={keys}>
		{#each options as item, i (i)}
			<button
				role="menuitem"
				type="button"
				disabled={item.disabled}
				tabindex="-1"
				data-autofocus={i === first ? '' : undefined}
				onclick={() => {
					open = false;
					(item.onclick ?? item.click)?.();
					onselect?.(item);
				}}
			>
				{#if item.icon}<Icon icon={item.icon} />{/if}
				{item.label}
			</button>
		{/each}
	</div>
</Popover>

<style lang="sass">
.sl-context-target
	min-width: 0
	-webkit-touch-callout: none
	&:focus-visible
		outline: var(--sl-focus-ring)
		outline-offset: 3px

.actions
	display: grid
	width: min(13rem, 75vw)
	--icon-size: 1.125rem

	button
		display: flex
		align-items: center
		gap: .625rem
		min-height: var(--sl-control-height)
		padding: .4rem .75rem
		border: none
		border-radius: var(--border-radius)
		color: inherit
		background: transparent
		font: inherit
		text-align: start
		overflow-wrap: anywhere
		cursor: pointer
		transition: background-color var(--sl-duration)

		&:disabled
			opacity: var(--sl-disabled-opacity)
			cursor: not-allowed

		&:enabled:is(:hover, :focus)
			background: var(--accent-soft)
			color: var(--accent)
			outline: none

			@media (forced-colors: active)
				outline: 2px solid Highlight
				outline-offset: -2px

		&:active:enabled
			background-color: var(--sl-pressed)

		@media (pointer: coarse)
			min-height: var(--sl-touch-target)
</style>

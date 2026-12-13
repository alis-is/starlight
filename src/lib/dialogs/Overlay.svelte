<script lang="ts">
	import { getContext, setContext, untrack, type Snippet } from 'svelte';
	import Button from '../components/Button.svelte';
	import { getLocale } from '../internal/locale.ts';
	import { isTopLayer, isTopModal, layerContext, mountModal } from '../internal/modal-stack.ts';
	import { observeVisualViewport, swipeToDismiss } from '../internal/sheet.ts';

	interface Props {
		open?: boolean;
		persistent?: boolean;
		/** Show a confirmation before dismissing an edited panel. */
		dirty?: boolean;
		dismissible?: boolean;
		placement?: 'center' | 'start' | 'end';
		class?: string;
		'aria-label'?: string;
		'aria-labelledby'?: string;
		'aria-describedby'?: string;
		ondismiss?: () => void;
		children?: Snippet<[{ close: () => void }]>;
	}

	let {
		open = $bindable(false),
		persistent = false,
		dirty = false,
		dismissible = true,
		placement = 'center',
		class: klass = '',
		'aria-label': label,
		'aria-labelledby': labelledBy,
		'aria-describedby': describedBy,
		ondismiss,
		children
	}: Props = $props();

	const i18n = getLocale();
	const guardId = $props.id();
	let dialog: HTMLDialogElement;
	let content: HTMLDivElement;
	let hasGuard = $state(false);
	let confirming = $state(false);
	let guard = $state<HTMLDialogElement>();
	let backdropPressed = false;
	let mounted = $state(false);
	const outerLayer = getContext<(() => boolean) | undefined>(layerContext);
	setContext(layerContext, () => mounted);

	$effect(() => {
		if (!open || outerLayer?.() === false) return;
		const unmount = untrack(() => mountModal(dialog, forceClose));
		mounted = true;
		const stopViewport = observeVisualViewport(dialog);
		const panel = content.firstElementChild;
		const stop =
			panel instanceof HTMLElement && panel.classList.contains('sl-dialog-panel')
				? observePanelSize(panel)
				: undefined;
		return () => {
			stop?.();
			stopViewport?.();
			unmount();
			mounted = false;
		};
	});

	$effect(() => {
		if (!mounted || !dismissible) return;
		const panel = content.firstElementChild;
		if (!(panel instanceof HTMLElement) || !panel.classList.contains('sl-card')) return;
		const mobile = matchMedia(
			placement === 'center' ? '(pointer: coarse) and (max-width: 32rem)' : '(max-width: 40rem)'
		);
		return swipeToDismiss(panel, dialog, () => mobile.matches, close);
	});

	$effect(() => {
		if (!open || !dirty || !dismissible) {
			confirming = false;
			return;
		}
		const modal = guard;
		if (confirming && modal) {
			const unmount = untrack(() => mountModal(modal, keepEditing, dialog));
			const stopViewport = observeVisualViewport(modal);
			return () => {
				stopViewport?.();
				unmount();
			};
		}
	});

	function observePanelSize(panel: HTMLElement) {
		let previous: ResizeObserverSize | undefined;
		const observer = new ResizeObserver(([entry]) => {
			const next = entry.borderBoxSize[0];
			const from = previous;
			previous = next;
			if (
				!from ||
				!next ||
				from.inlineSize !== next.inlineSize ||
				Math.abs(next.blockSize - from.blockSize) < 1
			)
				return;
			if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
			// Pause observation until the panel returns to its natural height.
			observer.disconnect();
			panel.style.setProperty('--_dialog-from-height', from.blockSize + 'px');
			panel.style.setProperty('--_dialog-to-height', next.blockSize + 'px');
			panel.setAttribute('data-dialog-resizing', '');
		});

		function clearSize() {
			panel.removeAttribute('data-dialog-resizing');
			panel.style.removeProperty('--_dialog-from-height');
			panel.style.removeProperty('--_dialog-to-height');
		}

		function resume(event: AnimationEvent) {
			if (event.target !== panel || event.animationName !== 'sl-dialog-resize') return;
			clearSize();
			observer.observe(panel, { box: 'border-box' });
		}

		panel.addEventListener('animationend', resume);
		panel.addEventListener('animationcancel', resume);
		observer.observe(panel, { box: 'border-box' });
		return () => {
			observer.disconnect();
			panel.removeEventListener('animationend', resume);
			panel.removeEventListener('animationcancel', resume);
			clearSize();
		};
	}

	function dismiss() {
		if (ondismiss) ondismiss();
		else open = false;
	}

	function forceClose() {
		if (!open) return;
		confirming = false;
		ondismiss?.();
		open = false;
	}

	function close() {
		if (!dismissible || !isTopModal(dialog)) return;
		if (dirty) {
			hasGuard = true;
			confirming = true;
		} else dismiss();
	}

	function keepEditing() {
		confirming = false;
	}

	function discard() {
		confirming = false;
		dismiss();
	}

	function cancelGuard(event: Event) {
		event.preventDefault();
		keepEditing();
	}

	function oncancel(event: Event) {
		event.preventDefault();
		if (isTopLayer(dialog)) close();
	}

	function onclose() {
		if (dialog.open || !open) return;
		forceClose();
	}

	function isBackdrop(event: MouseEvent) {
		return event.target === dialog || event.target === content;
	}

	function onclick(event: MouseEvent) {
		if (!persistent && backdropPressed && isBackdrop(event)) close();
		backdropPressed = false;
	}

	function onsubmit(event: SubmitEvent) {
		const form = event.target;
		if (
			(!dirty && dismissible) ||
			event.defaultPrevented ||
			!(form instanceof HTMLFormElement) ||
			form.closest('dialog') !== dialog ||
			(event.submitter?.getAttribute('formmethod') ?? form.method) !== 'dialog'
		)
			return;
		event.preventDefault();
		close();
	}
</script>

<dialog
	bind:this={dialog}
	class={klass}
	data-placement={placement}
	aria-label={label ?? (labelledBy ? undefined : i18n.text('Dialog'))}
	aria-labelledby={labelledBy}
	aria-describedby={describedBy}
	{oncancel}
	{onclose}
	{onsubmit}
	onpointerdown={(event) => (backdropPressed = isTopLayer(dialog) && isBackdrop(event))}
	onpointercancel={() => (backdropPressed = false)}
	{onclick}
>
	<div class="content" bind:this={content}>
		{@render children?.({ close })}
	</div>
</dialog>

{#if hasGuard}
	<dialog
		bind:this={guard}
		class="guard"
		role="alertdialog"
		aria-modal="true"
		aria-labelledby={guardId}
		aria-describedby={guardId + '-message'}
		oncancel={cancelGuard}
		onclose={() => !guard?.open && keepEditing()}
	>
		<div class="guard-panel sl-card">
			<h2 class="sl-dialog-title" id={guardId}>{i18n.text('Discard unsaved changes?')}</h2>
			<p id={guardId + '-message'}>
				{i18n.text('Your changes will be lost if you close this panel.')}
			</p>
			<div class="sl-dialog-actions">
				<Button
					type="button"
					variant="secondary"
					autofocus
					label={i18n.text('Keep editing')}
					onclick={keepEditing}
				/>
				<Button
					type="button"
					variant="destructive"
					label={i18n.text('Discard changes')}
					onclick={discard}
				/>
			</div>
		</div>
	</dialog>
{/if}

<style lang="sass">
dialog
	--_dialog-duration: calc(var(--sl-exit, 1) * var(--sl-duration, 150ms))
	--_dialog-ease: var(--sl-ease, ease-out)
	position: fixed
	inset: var(--_viewport-top, 0px) var(--_viewport-right, 0px) var(--_viewport-bottom, 0px) var(--_viewport-left, 0px)
	width: auto
	height: auto
	max-width: none
	max-height: none
	margin: 0
	padding: 0
	border: 0
	background: transparent
	color: inherit
	overflow: hidden
	opacity: 0
	transition: opacity var(--_dialog-duration) var(--_dialog-ease), display var(--_dialog-duration) allow-discrete, overlay var(--_dialog-duration) allow-discrete

	@media (prefers-reduced-motion: reduce)
		--_dialog-duration: 0s

	&::backdrop
		background-color: var(--dialog-background-color, #0008)
		background-image: var(--dialog-background-image, none)
		backdrop-filter: var(--dialog-backdrop-filter, var(--blur-filter))
		opacity: 0
		transition: inherit

	&:not([open]), &:not([open])::backdrop
		pointer-events: none

	&[open]
		--_dialog-duration: calc(var(--sl-enter, 1.35) * var(--sl-duration, 150ms))

		@media (prefers-reduced-motion: reduce)
			--_dialog-duration: 0s

	&[open], &[open]::backdrop
		opacity: 1

		@starting-style
			opacity: 0

.content
	display: flex
	align-items: safe center
	justify-content: safe center
	box-sizing: border-box
	height: 100%
	padding: var(--dialog-viewport-padding, max(1rem, var(--spacing)))
	overscroll-behavior: contain
	overflow: auto

	> :global(.sl-card:not(.sl-drawer))
		box-shadow: var(--dialog-box-shadow, var(--sl-elevation-3, 0 20px 60px -16px #0005))

dialog[data-placement]:not([data-placement="center"]) .content
	align-items: stretch
	padding: 0
	overflow: clip

dialog[data-placement="start"] .content
	justify-content: flex-start

dialog[data-placement="end"] .content
	justify-content: flex-end

@media (max-width: 40rem)
	dialog[data-placement]:not([data-placement="center"]) .content
		align-items: flex-end
		justify-content: stretch

.guard
	display: none
	max-width: calc(100dvw - 1.5rem)
	max-height: max(0px, calc(var(--_viewport-height, 100dvh) - 1.5rem))
	width: min(28rem, max(0px, calc(var(--_viewport-width, 100dvw) - 1.5rem)))
	height: fit-content
	margin: auto
	overflow: auto

	&[open]
		display: block

	&::backdrop
		backdrop-filter: none

.guard-panel
	--_dialog-gap: 1.125rem
	display: grid
	gap: var(--_dialog-gap)
	padding: clamp(1.125rem, 5vw, 1.75rem)
	border-radius: var(--dialog-radius, calc(2 * var(--border-radius)))
	box-shadow: var(--sl-elevation-2, var(--menu-box-shadow))

	p
		margin: 0
		color: color-mix(in srgb, currentColor 77%, var(--card-background-color))
		line-height: 1.55

@media (pointer: coarse) and (max-width: 32rem)
	.content
		align-items: safe end
		padding: var(--dialog-viewport-padding, .75rem)
		padding-block-end: max(var(--dialog-viewport-padding, .75rem), env(safe-area-inset-bottom))

		> :global(.sl-dialog-panel)
			flex-grow: 1

dialog[open] .content > :global(.sl-card[data-sheet-dragging])
	--_sheet-translate-duration: 0s
	translate: 0 var(--_sheet-drag, 0px)

@media (prefers-reduced-motion: no-preference)
	.content > :global(.sl-dialog-panel[data-dialog-resizing])
		animation: sl-dialog-resize var(--sl-duration, 150ms) ease-out

	@keyframes -global-sl-dialog-resize
		from
			height: var(--_dialog-from-height)
		to
			height: var(--_dialog-to-height)

	.content > :global(.sl-card:not(.sl-drawer))
		--_panel-offset: .375rem
		--_panel-enter-offset: .75rem
		--_panel-scale: .985
		--_panel-enter-scale: .975
		translate: 0 var(--_panel-offset)
		scale: var(--_panel-scale)
		transition: translate var(--_sheet-translate-duration, var(--_dialog-duration)) var(--_dialog-ease), scale var(--_dialog-duration) var(--_dialog-ease)

		@media (pointer: coarse) and (max-width: 32rem)
			--_panel-offset: 100%
			--_panel-enter-offset: 1.25rem
			--_panel-scale: 1
			--_panel-enter-scale: 1

	dialog[open] .content > :global(.sl-card:not(.sl-drawer))
		translate: 0 var(--_sheet-drag, 0px)
		scale: none

		@starting-style
			translate: 0 var(--_panel-enter-offset)
			scale: var(--_panel-enter-scale)

.content > :global(.sl-dialog-panel)
	--_message-color: var(--dialog-message-color, color-mix(in srgb, currentColor 77%, var(--card-background-color)))
	display: grid
	grid-template-columns: minmax(0, 1fr)
	grid-template-rows: max-content
	grid-auto-rows: max-content
	max-height: min(100%, var(--_panel-max-height, 100%))
	--_inset: clamp(1.25rem, min(6vw, calc(var(--_viewport-width, 100dvw) * .06)), 2rem)
	--_dialog-padding: var(--dialog-padding, var(--_inset) var(--_inset) var(--_end-inset, var(--_inset)))
	--_dialog-gap: var(--dialog-gap, clamp(1.125rem, 4vw, 1.5rem))
	gap: var(--_dialog-gap)
	border-radius: var(--dialog-radius, calc(2 * var(--border-radius)))
	padding: var(--_panel-padding, var(--_dialog-padding))
	overflow: visible
	overflow-wrap: anywhere

	&:has(> :global(.sl-dialog-body:not(:empty)))
		grid-template-rows: max-content minmax(0, 1fr)

	// Center the actions between the divider and the bottom edge.
	&:has(> :global(.sl-dialog-footer))
		--_end-inset: var(--_dialog-gap)

.content :global(.sl-dialog-body)
	display: grid
	grid-template-columns: minmax(0, 1fr)
	grid-auto-rows: max-content
	gap: var(--_dialog-gap)
	min-height: 0
	overflow: auto
	overscroll-behavior: contain
	// Give focus rings room without changing the panel's content alignment.
	margin: -.25rem
	padding: .25rem
	scroll-padding: .25rem

	&:empty
		display: none

.content :global(.sl-dialog-footer)
	display: grid
	grid-template-columns: minmax(0, 1fr)
	gap: var(--dialog-action-gap, .75rem)

.content :global(.sl-dialog-title), .guard-panel .sl-dialog-title
	margin: 0
	font-size: var(--dialog-title-size, 1.25rem)
	font-weight: 650
	letter-spacing: -.02em
	line-height: 1.3

.content :global(.sl-dialog-message)
	margin: 0
	line-height: 1.6
	text-wrap: pretty
	color: var(--_message-color)

.content :global(.sl-dialog-actions), .guard-panel .sl-dialog-actions
	--button-width: auto
	--button-whitespace: normal
	display: flex
	flex-wrap: wrap
	justify-content: flex-end
	gap: var(--dialog-action-gap, .75rem)
	margin-block-start: .25rem
	padding-block-start: var(--_dialog-gap)
	border-block-start: 1px solid color-mix(in srgb, var(--frost-border-color) 65%, transparent)

	@media (forced-colors: active)
		border-block-start-color: GrayText

	> :global(button)
		min-width: min(100%, 5.75rem)
		max-width: 100%
		min-height: 2.625rem
		overflow-wrap: anywhere

		@media (pointer: coarse)
			min-height: var(--sl-touch-target)

	@media (max-width: 30rem)
		> :global(button)
			min-width: 0
			flex: 1 1 0
</style>

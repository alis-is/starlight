<script lang="ts">
	import { withExits } from '../internal/with-exits.svelte.ts';
	import { getLocale } from '../internal/locale.ts';
	import Alert from './Alert.svelte';
	import {
		getToasts,
		dismissToast,
		getToastTiming,
		setToastPaused,
		type ToastItem,
		type ToastTiming
	} from './toast.svelte';

	interface Props {
		position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'top' | 'bottom';
		/** Show a countdown for timed notifications. */
		showProgress?: boolean;
		class?: string;
	}

	const i18n = getLocale();
	let { position = 'bottom-right', showProgress = false, class: klass = '' }: Props = $props();

	function toastRow(toast: ToastItem) {
		return { toast, timing: getToastTiming(toast.id) };
	}

	const stack = withExits(
		() => getToasts().map(toastRow),
		(row) => row.toast.id
	);

	function interact(node: HTMLElement, id: number) {
		const events = new AbortController();
		const options = { signal: events.signal };
		let hovered = false;
		let focused = false;
		let swipe: { pointerId: number; x: number; y: number } | undefined;
		const sync = () => setToastPaused(id, node, hovered || focused || swipe !== undefined);

		function startSwipe(event: PointerEvent) {
			if (swipe || !event.isPrimary || event.button !== 0) return;
			if (event.target instanceof Element && event.target.closest('button')) return;
			swipe = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
			node.setPointerCapture(event.pointerId);
			node.classList.add('swiping');
			sync();
		}

		function moveSwipe(event: PointerEvent) {
			if (!swipe || event.pointerId !== swipe.pointerId) return;
			const x = event.clientX - swipe.x;
			const y = event.clientY - swipe.y;
			const offset = Math.abs(x) > Math.max(6, Math.abs(y)) ? x : 0;
			node.style.setProperty('--toast-swipe', `${offset}px`);
		}

		function endSwipe(event: PointerEvent) {
			if (!swipe || event.pointerId !== swipe.pointerId) return;
			const x = Math.abs(event.clientX - swipe.x);
			const y = Math.abs(event.clientY - swipe.y);
			swipe = undefined;
			node.classList.remove('swiping');
			if (event.type === 'pointerup' && x >= 64 && x > y) {
				dismissToast(id);
				return;
			}
			node.style.removeProperty('--toast-swipe');
			sync();
		}

		node.addEventListener(
			'pointerenter',
			(event) => {
				hovered = event.pointerType !== 'touch';
				sync();
			},
			options
		);
		node.addEventListener(
			'pointerleave',
			() => {
				hovered = false;
				sync();
			},
			options
		);
		node.addEventListener(
			'focusin',
			() => {
				focused = true;
				sync();
			},
			options
		);
		node.addEventListener(
			'focusout',
			(event) => {
				focused = event.relatedTarget instanceof Node && node.contains(event.relatedTarget);
				sync();
			},
			options
		);
		node.addEventListener('pointerdown', startSwipe, options);
		node.addEventListener('pointermove', moveSwipe, options);
		node.addEventListener('pointerup', endSwipe, options);
		node.addEventListener('pointercancel', endSwipe, options);
		node.addEventListener('lostpointercapture', endSwipe, options);

		return {
			destroy() {
				events.abort();
				setToastPaused(id, node, false);
			}
		};
	}

	// Each deadline change starts the CSS countdown from this offset.
	function elapsed(timing: ToastTiming) {
		const { duration, remaining, deadline } = timing;
		const timeLeft = deadline === null ? remaining : Math.max(0, deadline - performance.now());
		return duration - timeLeft;
	}
</script>

<div class="sl-toaster {position} {klass}" role="region" aria-label={i18n.text('Notifications')}>
	{#each stack.rows as { toast: t, timing } (t.id)}
		{@const closing = stack.exiting(t.id)}
		{@const action = t.action}
		<div class="sl-toast-slot" class:closing inert={closing} {@attach stack.exit(t.id)}>
			<div class="sl-toast {t.variant}" use:interact={t.id}>
				<Alert variant={t.variant} title={t.title} dismissible ondismiss={() => dismissToast(t.id)}>
					{t.message}
					{#if action}
						<button
							type="button"
							class="sl-toast-action"
							onclick={() => {
								dismissToast(t.id);
								action.onclick();
							}}
						>
							{action.label}
						</button>
					{/if}
				</Alert>
				{#if showProgress && timing}
					<div class="sl-toast-progress" aria-hidden="true">
						{#key timing.deadline}
							<div
								class="sl-toast-progress-fill"
								class:paused={timing.deadline === null}
								style:--toast-duration={`${timing.duration}ms`}
								style:--toast-delay={`${-elapsed(timing)}ms`}
							></div>
						{/key}
					</div>
				{/if}
			</div>
		</div>
	{/each}
</div>

<style lang="sass">
.sl-toaster
	position: fixed
	z-index: var(--toaster-z-index, 200)
	display: flex
	flex-direction: column
	width: min(var(--toast-width, 360px), calc(100vw - 2 * var(--spacing)))
	pointer-events: none

	&.top-left, &.top-right, &.top
		top: var(--spacing)
		--toast-enter-y: -8px
	&.bottom-left, &.bottom-right, &.bottom
		bottom: var(--spacing)
		flex-direction: column-reverse

		.sl-toast
			margin-block: var(--spacing-f2) 0
	&.top-left, &.bottom-left
		left: var(--spacing)
	&.top-right, &.bottom-right
		right: var(--spacing)
	&.top, &.bottom
		left: 50%
		transform: translateX(-50%)

	.sl-toast-slot
		display: grid
		grid-template-rows: minmax(0, 1fr)

		&.closing
			overflow: hidden
			@media (prefers-reduced-motion: no-preference)
				animation: toast-exit calc(var(--sl-duration, 150ms) * 1.6) cubic-bezier(.37, 0, .63, 1) both

	.sl-toast
		min-block-size: 0
		margin-block-end: var(--spacing-f2)
		position: relative
		pointer-events: auto
		border-radius: var(--border-radius)
		background: var(--menu-background-color)
		backdrop-filter: var(--blur-filter)
		box-shadow: var(--menu-box-shadow, 0 8px 24px rgba(0, 0, 0, 0.25))
		touch-action: pan-y pinch-zoom
		translate: var(--toast-swipe, none)
		transition: translate var(--sl-duration, .15s) var(--sl-ease, ease)
		animation: toast-enter calc(var(--sl-duration, 150ms) * 1.4) cubic-bezier(.333, 1, .667, 1)

		&:global(.swiping)
			transition: none
			user-select: none

		&.success
			--toast-progress-color: var(--success-color)
		&.warning
			--toast-progress-color: var(--warning-color)
		&.error
			--toast-progress-color: var(--error-color)

	.sl-toast-action
		display: block
		margin-block-start: var(--spacing-f2)
		padding: .25em .6em
		border: 0
		border-radius: calc(var(--border-radius) / 2)
		background: color-mix(in srgb, var(--c) 14%, transparent)
		color: var(--text-color)
		font: inherit
		font-weight: 600
		cursor: pointer
		touch-action: manipulation

		&:hover
			background: color-mix(in srgb, var(--c) 24%, transparent)

		&:enabled:active
			background-color: color-mix(in srgb, var(--c) 30%, transparent)
		&:focus-visible
			outline: var(--sl-focus-ring, 2px solid currentColor)
			outline-offset: 2px

		@media (pointer: coarse)
			min-width: var(--sl-touch-target, 2.75rem)
			min-height: var(--sl-touch-target, 2.75rem)

	.sl-toast-progress
		position: absolute
		pointer-events: none
		inset-inline: max(1px, calc(var(--border-radius) / 2))
		inset-block-end: 1px
		height: 2px
		border-radius: 999px
		overflow: hidden
		color: var(--toast-progress-color, var(--accent))
		background-color: color-mix(in srgb, currentColor 20%, transparent)

	.sl-toast-progress-fill
		height: 100%
		background-color: currentColor
		transform-origin: left center
		animation: toast-countdown var(--toast-duration) linear var(--toast-delay) both

		&.paused
			animation-play-state: paused

		&:dir(rtl)
			transform-origin: right center

@media (prefers-reduced-motion: reduce)
	.sl-toaster .sl-toast
		transition: none
		translate: none
		animation: none

	.sl-toast-progress
		display: none

@keyframes toast-enter
	from
		opacity: 0
		transform: translateY(var(--toast-enter-y, 8px))

@keyframes toast-exit
	from
		grid-template-rows: minmax(0, 1fr)
		opacity: 1
		translate: 0 0
	50%
		opacity: .25
	to
		grid-template-rows: minmax(0, 0fr)
		opacity: 0
		translate: 0 -3px

@keyframes toast-countdown
	from
		transform: scaleX(1)
	to
		transform: scaleX(0)
</style>

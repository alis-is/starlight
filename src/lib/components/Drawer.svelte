<script lang="ts">
	import type { Snippet } from 'svelte';
	import Overlay from '../dialogs/Overlay.svelte';
	import { getLocale } from '../internal/locale.ts';
	import { scrollable } from '../internal/scrollable.ts';
	import Button from './Button.svelte';

	interface Props {
		open?: boolean;
		title: string;
		description?: string;
		/** The inline edge on wider screens. A narrow viewport uses a bottom sheet. */
		side?: 'start' | 'end';
		persistent?: boolean;
		/** Show a confirmation before closing an edited drawer. */
		dirty?: boolean;
		ondismiss?: () => void;
		children: Snippet<[{ close: () => void }]>;
		actions?: Snippet<[{ close: () => void }]>;
	}

	let {
		open = $bindable(false),
		title,
		description,
		side = 'end',
		persistent = false,
		dirty = false,
		ondismiss,
		children: body,
		actions
	}: Props = $props();

	const id = $props.id();
	const i18n = getLocale();

	function dismiss() {
		open = false;
		ondismiss?.();
	}
</script>

<Overlay
	bind:open
	placement={side}
	{persistent}
	{dirty}
	aria-labelledby={id}
	aria-describedby={description ? id + '-description' : undefined}
	ondismiss={dismiss}
>
	{#snippet children({ close })}
		<div class="sl-card sl-drawer" data-side={side} data-open={open ? '' : undefined}>
			<header>
				<div>
					<h2 {id}>{title}</h2>
					{#if description}<p id={id + '-description'}>{description}</p>{/if}
				</div>
			</header>
			<div class="body" use:scrollable={open}>{@render body({ close })}</div>
			{#if actions}
				<footer>{@render actions({ close })}</footer>
			{/if}
			<div class="dismiss">
				<Button type="button" variant="ghost" iconOnly label={i18n.text('Dismiss')} onclick={close}>
					<svg
						aria-hidden="true"
						viewBox="0 0 20 20"
						fill="none"
						stroke="currentColor"
						stroke-width="1.6"
						stroke-linecap="round"
					>
						<path d="m5 5 10 10M15 5 5 15" />
					</svg>
				</Button>
			</div>
		</div>
	{/snippet}
</Overlay>

<style lang="sass">
.sl-drawer
	--_drawer-padding: var(--drawer-padding, clamp(1.125rem, 4vw, 1.75rem))
	--_drawer-slide: 100% 0
	--_drawer-radius: var(--drawer-radius, calc(2 * var(--border-radius)))
	--_drawer-duration: calc(var(--sl-settle, 1.6) * var(--sl-duration, 150ms))
	display: grid
	grid-template-columns: minmax(0, 1fr)
	grid-template-rows: auto minmax(0, 1fr)
	width: min(100%, var(--drawer-width, 28rem))
	min-height: 0
	padding: 0
	overflow: hidden
	overflow-wrap: anywhere
	border-radius: var(--_drawer-radius) 0 0 var(--_drawer-radius)
	box-shadow: var(--drawer-box-shadow, var(--sl-elevation-2))

	&:where(:dir(rtl), [data-side="start"])
		--_drawer-slide: -100% 0
		border-radius: 0 var(--_drawer-radius) var(--_drawer-radius) 0

	&:where([data-side="start"]:dir(rtl))
		--_drawer-slide: 100% 0
		border-radius: var(--_drawer-radius) 0 0 var(--_drawer-radius)

	@media (max-width: 40rem)
		--_drawer-slide: 0 100%
		width: 100%
		max-height: min(100%, calc(var(--_viewport-height, 100dvh) * .9))
		padding-block-end: env(safe-area-inset-bottom, 0px)
		border-radius: var(--_drawer-radius) var(--_drawer-radius) 0 0

header, .dismiss
	grid-area: 1 / 1

header
	padding: var(--_drawer-padding)
	padding-inline-end: calc(var(--_drawer-padding) + var(--sl-control-height, 2.5rem) + .75rem)
	border-block-end: 1px solid var(--sl-border, var(--frost-border-color))
	max-height: max(2.5rem, calc(var(--_viewport-height, 100dvh) * .28))
	overflow: auto

h2
	margin: 0
	font-size: var(--dialog-title-size, 1.25rem)
	font-weight: 650
	line-height: 1.3
	letter-spacing: -.02em

p
	margin: .375rem 0 0
	color: var(--sl-muted, var(--hint-color))
	line-height: 1.55

.dismiss
	--button-icon-size: var(--sl-control-height, 2.5rem)
	align-self: start
	justify-self: end
	margin: var(--_drawer-padding)
	margin-block-start: max(.375rem, calc(var(--_drawer-padding) - .375rem))
	margin-inline-end: max(.375rem, calc(var(--_drawer-padding) - .375rem))

	svg
		color: var(--hint-color)

	&:is(:hover, :focus-within) svg
		color: var(--text-color)

.body
	padding: var(--_drawer-padding)
	overflow: auto
	overscroll-behavior: contain
	scroll-padding: var(--_drawer-padding)

footer
	--button-width: auto
	display: flex
	align-items: center
	justify-content: flex-end
	flex-wrap: wrap
	gap: .625rem
	padding: var(--_drawer-padding)
	border-block-start: 1px solid var(--sl-border, var(--frost-border-color))

@media (prefers-reduced-motion: no-preference)
	.sl-drawer
		translate: var(--_drawer-slide)
		transition: translate calc(var(--sl-exit, 1) * var(--sl-duration, 150ms)) var(--sl-ease, ease-out)

	.sl-drawer[data-open]
		translate: 0 var(--_sheet-drag, 0px)
		transition: translate var(--_sheet-translate-duration, var(--_drawer-duration)) var(--sl-ease, ease-out)

		@starting-style
			translate: var(--_drawer-slide)

</style>

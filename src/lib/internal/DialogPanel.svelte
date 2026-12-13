<script lang="ts" generics="T extends { title: string; message: string }">
	import { scrollable } from './scrollable.ts';
	import type { Snippet } from 'svelte';
	import Overlay from '../dialogs/Overlay.svelte';
	import Button from '../components/Button.svelte';
	import { getLocale } from './locale.ts';

	interface Props {
		open: boolean;
		kind: 'alert' | 'confirm' | 'prompt' | 'select' | 'file' | 'custom';
		titleId: string;
		state: T;
		title?: Snippet<[T]>;
		message?: Snippet<[T]>;
		destructive?: boolean;
		persistent?: boolean;
		dirty?: boolean;
		disabled?: boolean;
		ondismiss: () => void;
		children?: Snippet;
		status?: Snippet;
		actions?: Snippet<[() => void]>;
	}

	let {
		open = $bindable(),
		kind,
		titleId,
		state,
		title,
		message,
		destructive = false,
		persistent = kind !== 'alert',
		dirty,
		disabled = false,
		ondismiss,
		children: body,
		status,
		actions
	}: Props = $props();

	const messageId = $derived(`${titleId}-message`);
	const i18n = getLocale();
</script>

<Overlay
	bind:open
	{persistent}
	{dirty}
	dismissible={!disabled}
	aria-labelledby={titleId}
	aria-describedby={message || state.message ? messageId : undefined}
	{ondismiss}
>
	{#snippet children({ close })}
		<div class="{kind}-wrap sl-card sl-dialog-panel" class:destructive>
			<div class="heading">
				{#if title}
					<div id={titleId} use:scrollable={open}>{@render title(state)}</div>
				{:else}
					<span class="symbol" aria-hidden="true">
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="1.75"
							stroke-linecap="round"
							stroke-linejoin="round"
						>
							{#if destructive}
								<path
									d="M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3zM12 9v4m0 4h.01"
								/>
							{:else if kind === 'custom'}
								<path
									fill="currentColor"
									stroke="none"
									d="M12 0C13 9 15 11 24 12C15 13 13 15 12 24C11 15 9 13 0 12C9 11 11 9 12 0Z"
								/>
							{:else if kind === 'prompt'}
								<path d="m15 6 3 3M4 20l4-1L20 7a2.12 2.12 0 0 0-3-3L5 16z" />
							{:else if kind === 'select'}
								<path d="M4 6h.01M4 12h.01M4 18h.01M9 6h11M9 12h11M9 18h7" />
							{:else if kind === 'file'}
								<path d="M12 15V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
							{:else}
								<circle cx="12" cy="12" r="9" />
								{#if kind === 'confirm'}
									<path d="M9.5 9a2.55 2.55 0 1 1 4.1 2.1Q12 12 12 13.4M12 17h.01" />
								{:else}
									<path d="M12 11v5m0-9h.01" />
								{/if}
							{/if}
						</svg>
					</span>
					<h2 class="sl-dialog-title" id={titleId} use:scrollable={open}>{state.title}</h2>
				{/if}
			</div>
			{#if message || state.message || body}
				<div class="sl-dialog-body" use:scrollable={open}>
					{#if message}
						<div id={messageId}>{@render message(state)}</div>
					{:else if state.message}
						<p class="sl-dialog-message" id={messageId}>{state.message}</p>
					{/if}
					{@render body?.()}
				</div>
			{/if}
			{#if status || actions}
				<footer class="sl-dialog-footer">
					{@render status?.()}
					{#if actions}
						<div class="sl-dialog-actions">{@render actions(close)}</div>
					{/if}
				</footer>
			{/if}
			<!-- Keep native initial focus on the field or the safe action. -->
			<div class="dismiss">
				<Button
					type="button"
					variant="ghost"
					iconOnly
					label={i18n.text('Dismiss')}
					{disabled}
					onclick={close}
				>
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
@each $kind in alert, confirm, prompt, select, custom
	.#{$kind}-wrap
		width: var(--#{$kind}-dialog-width, var(--dialog-width, 30rem))
		min-width: min(100%, var(--#{$kind}-dialog-min-width, 280px))
		max-width: min(100%, var(--#{$kind}-dialog-max-width, 500px))
		--_panel-padding: var(--#{$kind}-dialog-padding, var(--_dialog-padding))

.file-wrap
	@extend .prompt-wrap

.confirm-wrap .sl-dialog-message
	text-align: var(--confirm-dialog-message-align, start)
	font-weight: var(--confirm-dialog-font-weight-message)
	color: var(--confirm-dialog-message-color, var(--_message-color))

.heading, .dismiss
	grid-area: 1 / 1

.heading
	display: flex
	align-items: center
	gap: .875rem
	min-width: 0
	padding-inline-end: 3.25rem

	> :last-child
		max-height: max(2.5rem, min(30dvh, calc(var(--_viewport-height, 100dvh) * .3)))
		overflow: auto

.dismiss
	align-self: center
	justify-self: end
	--button-icon-size: 2.25rem
	margin-inline-end: -.375rem

	svg
		color: var(--hint-color)

	&:is(:hover, :focus-within) svg
		color: var(--text-color)

.symbol
	display: grid
	place-items: center
	flex: none
	width: 2.5rem
	aspect-ratio: 1
	border-radius: calc(1.35 * var(--border-radius))
	color: var(--accent)
	background-color: var(--accent-soft)

	@media (forced-colors: active)
		outline: 1px solid CanvasText
		outline-offset: -1px

	svg
		width: 1.375rem
		height: 1.375rem

.destructive .symbol
	color: var(--error-color)
	background-color: color-mix(in srgb, currentColor 7%, transparent)
</style>

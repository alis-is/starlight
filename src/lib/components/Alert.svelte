<script lang="ts">
	import { getLocale } from '../internal/locale.ts';
	import type { Snippet } from 'svelte';
	import SuccessMark from '../internal/SuccessMark.svelte';

	interface Props {
		variant?: 'info' | 'success' | 'warning' | 'error';
		title?: string;
		/** Optional leading icon (kept icon-agnostic — pass any snippet). */
		icon?: Snippet;
		/** Show a dismiss button; fires `ondismiss`. */
		dismissible?: boolean;
		ondismiss?: () => void;
		children?: Snippet;
		class?: string;
	}

	const i18n = getLocale();
	let {
		variant = 'info',
		title,
		icon,
		dismissible = false,
		ondismiss,
		children,
		class: klass = ''
	}: Props = $props();
</script>

<div class="sl-alert {variant} {klass}" role="alert">
	<span class="sl-alert-icon" aria-hidden="true">
		{#if icon}
			{@render icon()}
		{:else if variant === 'success'}
			<SuccessMark />
		{:else}
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.8"
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				{#if variant === 'warning'}
					<path
						d="M10.3 4a2 2 0 0 1 3.4 0l8 13.5a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3Z M12 9v4m0 3.5h.01"
					/>
				{:else}
					<circle cx="12" cy="12" r="9" />
					<path d={variant === 'error' ? 'M12 7.5v5.5m0 3h.01' : 'M11 11h1v5m0-8.5h.01'} />
				{/if}
			</svg>
		{/if}
	</span>
	<div class="sl-alert-body">
		{#if title}<div class="sl-alert-title">{title}</div>{/if}
		{#if children}<div class="sl-alert-message">{@render children()}</div>{/if}
	</div>
	{#if dismissible}
		<button
			type="button"
			class="sl-alert-dismiss"
			aria-label={i18n.text('Dismiss')}
			onclick={() => ondismiss?.()}
		>
			<svg
				aria-hidden="true"
				width="16"
				height="16"
				viewBox="0 0 16 16"
				stroke="currentColor"
				stroke-width="1.6"
				stroke-linecap="round"
			>
				<path d="m3 3 10 10M13 3 3 13" />
			</svg>
		</button>
	{/if}
</div>

<style lang="sass">
.sl-alert
	--c: var(--accent)
	display: flex
	align-items: flex-start
	gap: max(.625rem, var(--spacing-f2))
	padding: var(--alert-padding, max(.75rem, var(--spacing)))
	border-radius: calc(1.4 * var(--border-radius))
	border: 1px solid color-mix(in srgb, var(--c) 28%, transparent)
	background: var(--alert-background, color-mix(in srgb, var(--c) 6%, transparent))
	color: var(--text-color)

	&.success
		--c: var(--success-color)
	&.warning
		--c: var(--warning-color)
	&.error
		--c: var(--error-color)

	.sl-alert-icon
		display: inline-flex
		flex: none
		color: color-mix(in srgb, var(--c) 80%, var(--text-color))
		background: color-mix(in srgb, var(--c) 12%, transparent)
		padding: .25rem
		box-sizing: content-box
		border-radius: 40%
		width: 1.25rem
		height: 1.25rem
		margin-block: -.125rem

		:global(svg)
			width: 100%
			height: 100%

		:global(svg:not([fill]))
			fill: currentColor

	.sl-alert-body
		flex: 1
		min-width: 0
		display: flex
		flex-direction: column
		gap: .2rem
		overflow-wrap: anywhere
		line-height: 1.5

	.sl-alert-title
		font-weight: 600
		color: color-mix(in srgb, var(--c) 55%, var(--text-color))

	.sl-alert-message
		color: color-mix(in srgb, var(--hint-color) 70%, var(--text-color))
		font-size: 0.92rem

	.sl-alert-dismiss
		flex: none
		cursor: pointer
		background: none
		border: none
		color: color-mix(in srgb, var(--hint-color) 70%, var(--text-color))
		display: grid
		place-items: center
		width: 2rem
		height: 2rem
		margin-block: -.25rem
		margin-inline-end: -.375rem
		padding: 0
		border-radius: calc(var(--border-radius) / 2)
		transition: color var(--sl-duration) var(--sl-ease), background-color var(--sl-duration) var(--sl-ease)

		@media (pointer: coarse)
			width: var(--sl-touch-target)
			height: var(--sl-touch-target)
			margin-block: -.625rem
			touch-action: manipulation

		&:hover, &:focus-visible
			color: var(--text-color)
			background-color: color-mix(in srgb, var(--c) 14%, transparent)

		&:enabled:active
			background-color: color-mix(in srgb, var(--c) 22%, transparent)

		&:focus-visible
			outline: var(--sl-focus-ring, 2px solid currentColor)
			outline-offset: 2px

@media (prefers-reduced-motion: reduce)
	.sl-alert .sl-alert-dismiss
		transition: none
</style>

<script lang="ts">
	import '../internal/nav-size.css';
	import '../internal/svg-icon.css';
	import type { Icon } from '../types.ts';
	import type { Snippet } from 'svelte';

	interface Props {
		label?: string;
		icon?: Icon;
		disabled?: boolean;
		/** @deprecated Use label. */
		text?: string;
		/** @deprecated Use icon. */
		icon_info?: Icon;
		/** @deprecated Use disabled. */
		isDisabled?: boolean;
		isActive?: boolean | undefined;
		/** Expanded state for an item that toggles a disclosure. */
		expanded?: boolean;
		path?: string | null;
		/** Current path, used to derive the active state when `isActive` is not given. */
		currentPath?: string | null;
		/** Framework-agnostic navigation hook. When provided, default anchor navigation is prevented and this is called instead (e.g. SvelteKit `goto`). */
		navigate?: (path: string) => void;
		children?: Snippet;
		onclick?: () => void;
	}

	let {
		text = '',
		label: labelProp,
		icon_info,
		icon: iconProp,
		isDisabled,
		disabled: disabledProp,
		isActive = undefined,
		expanded,
		path = null,
		currentPath = null,
		navigate,
		children,
		onclick
	}: Props = $props();

	const label = $derived(labelProp ?? text);
	const icon = $derived(iconProp ?? icon_info ?? { id: 'las-home', family: 'la' });
	const disabled = $derived(disabledProp ?? isDisabled ?? false);
	const handleClick = (event: Event) => {
		if (disabled) {
			event.preventDefault();
			return;
		}
		onclick?.();
		if (path && path !== '.' && navigate) {
			event.preventDefault();
			navigate(path);
		}
	};

	let active = $derived(isActive !== undefined ? isActive : !!path && currentPath === path);
</script>

{#snippet content()}
	{#if children}
		{@render children()}
	{:else}
		<div class="menu-item-icon svg-icon">
			{#if 'family' in icon}
				<i class="{icon.family} {icon.id}"></i>
			{:else}
				{@const Icon = icon}
				<Icon />
			{/if}
		</div>
	{/if}
	<div class="menu-item-text">
		<span>{label}</span>
	</div>
{/snippet}

<div class="menu-item-wrap" class:disabled class:active>
	{#if path !== null}
		<a
			class="menu-item"
			data-nav-label={label}
			href={path}
			aria-current={active ? 'page' : undefined}
			aria-disabled={disabled || undefined}
			tabindex={disabled ? -1 : undefined}
			onclick={handleClick}
		>
			{@render content()}
		</a>
	{:else}
		<button
			class="menu-item"
			data-nav-label={label}
			type="button"
			aria-expanded={expanded}
			{disabled}
			onclick={handleClick}
		>
			{@render content()}
		</button>
	{/if}
</div>

<style lang="sass">
.menu-item-wrap
	overflow: hidden
	position: relative
	color: var(--nav-menu-text-color, var(--hint-color))

	&.disabled
		opacity: var(--sl-disabled-opacity)

	.menu-item
		position: relative
		display: grid
		grid-template-columns: var(--nav-menu-size) minmax(0, 1fr)
		grid-template-areas: "icon text"
		height: var(--nav-menu-item-height)
		border-radius: var(--nav-menu-item-border-radius, var(--border-radius))
		width: 100%
		padding: 0
		border: none
		font: inherit
		color: inherit
		transition: var(--nav-menu-item-transition, color var(--sl-duration), background-color var(--sl-duration))
		cursor: pointer
		text-decoration: none
		background-color: var(--nav-menu-item-background-color, transparent)

		&:is(:hover, :focus-visible):not(:disabled, [aria-disabled="true"])
			background-color: var(--nav-menu-item-hover-background-color, color-mix(in srgb, var(--text-color) 6%, transparent))

		&:active:not(:disabled, [aria-disabled="true"])
			background-color: var(--sl-pressed)

		&:focus-visible
			outline: var(--sl-focus-ring, 2px solid var(--accent))
			outline-offset: -2px

		&:disabled, &[aria-disabled="true"]
			cursor: not-allowed

		.menu-item-icon
			grid-area: icon
			display: flex
			justify-content: center
			align-items: center
			position: relative

			--svg-icon-width: var(--nav-menu-icon-size, 1.5rem)
			--svg-icon-height: var(--nav-menu-icon-size, 1.5rem)
			--svg-icon-fill: currentColor

			i
				font-size: var(--nav-menu-icon-size, 1.5rem)

		.menu-item-text
			grid-area: text
			display: flex
			justify-content: flex-start
			align-items: center
			min-width: 0
			margin-inline-end: var(--spacing)
			opacity: var(--_nav-label-opacity, 1)
			translate: var(--_nav-label-offset, 0) 0

			@media (prefers-reduced-motion: no-preference)
				transition: opacity var(--sl-duration, 150ms), translate var(--sl-duration, 150ms) var(--sl-ease, ease-out)

			span
				overflow: hidden
				text-overflow: ellipsis
				text-align: start
				white-space: nowrap
				font-size: var(--nav-menu-font-size, .9375rem)

.active
	.menu-item
		background-color: var(--nav-menu-item-active-background-color, var(--accent-soft))
		color: var(--nav-menu-item-active-text-color, var(--accent))

		&:is(:hover, :focus-visible):not(:disabled, [aria-disabled="true"])
			background-color: var(--nav-menu-item-active-hover-background-color, color-mix(in srgb, var(--accent) 17%, transparent))

		&::before
			content: var(--nav-item-indicator-content, "")
			position: absolute
			inset-block: 29%
			inset-inline-start: 1px
			width: 2px
			border-radius: 2px
			background-color: var(--accent)
			pointer-events: none

	span
		font-weight: var(--nav-menu-item-active-font-weight, 600)

@media (prefers-reduced-motion: reduce)
	.menu-item-wrap .menu-item
		transition: none
</style>

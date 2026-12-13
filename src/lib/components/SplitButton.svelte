<script lang="ts" generics="T = unknown">
	import { getLocale } from '../internal/locale.ts';
	import AngleDown from '../svg/angle-down.svelte';
	import type { MenuItem } from '../types.ts';
	import Button, { type ButtonProps } from './Button.svelte';
	import ButtonGroup from './ButtonGroup.svelte';
	import Menu from './Menu.svelte';

	interface Props extends Omit<ButtonProps, 'onselect'> {
		items: MenuItem<T>[];
		menuLabel?: string;
		groupLabel?: string;
		align?: 'left' | 'right';
		menuDisabled?: boolean;
		onselect?: (item: MenuItem<T>) => void;
	}

	let {
		items,
		menuLabel,
		groupLabel,
		align = 'right',
		menuDisabled = false,
		onselect,
		disabled = false,
		type = 'button',
		variant = 'primary',
		class: klass = '',
		onclick,
		onkeydown,
		...button
	}: Props = $props();

	const i18n = getLocale();
</script>

<div class={['sl-split-button', klass]}>
	<Menu {items} {align} disabled={disabled || menuDisabled} {onselect}>
		{#snippet menuButton({ toggle, isOpen, popupId })}
			<ButtonGroup label={groupLabel}>
				<Button
					{...button}
					{type}
					{variant}
					{disabled}
					onclick={(event) => {
						if (isOpen) {
							toggle();
							event.currentTarget.focus({ preventScroll: true });
						}
						onclick?.(event);
					}}
					onkeydown={(event) => {
						onkeydown?.(event);
						if (event.key === 'ArrowDown' || event.key === 'ArrowUp') event.stopPropagation();
					}}
				/>
				<Button
					{variant}
					iconOnly
					type="button"
					class="split-toggle"
					disabled={disabled || menuDisabled}
					aria-label={menuLabel ?? i18n.text('More actions')}
					aria-haspopup="menu"
					aria-expanded={isOpen}
					aria-controls={isOpen ? popupId : undefined}
					onclick={(event) => {
						event.currentTarget.focus({ preventScroll: true });
						toggle();
					}}
				>
					<span class="chevron" class:open={isOpen} aria-hidden="true"><AngleDown /></span>
				</Button>
			</ButtonGroup>
		{/snippet}
	</Menu>
</div>

<style lang="sass">
.sl-split-button
	display: inline-block
	max-inline-size: 100%
	vertical-align: middle
	--button-icon-size: var(--sl-control-height, 2rem)

	:global(.split-toggle)
		flex: none

.chevron
	display: grid
	place-items: center

	@media (prefers-reduced-motion: no-preference)
		transition: transform var(--sl-duration, 150ms) var(--sl-ease, ease-out)

	&.open
		transform: rotate(180deg)
</style>

<script lang="ts" generics="T extends string | number">
	import { onMount, untrack } from 'svelte';
	import { onFormReset } from '../internal/form-reset.ts';
	import { getLocale } from '../internal/locale.ts';

	type Option = { label: string; value: T; disabled?: boolean };

	interface Props {
		options: Option[];
		value?: T;
		defaultValue?: T;
		label?: string;
		name?: string;
		form?: string;
		required?: boolean;
		disabled?: boolean;
		onchange?: (value: T) => void;
		class?: string;
	}

	let {
		options,
		value = $bindable(),
		defaultValue,
		label,
		name,
		form,
		required = false,
		disabled = false,
		onchange,
		class: klass = ''
	}: Props = $props();

	const i18n = getLocale();
	const initial = untrack(() => value);
	const resetValue = $derived(defaultValue ?? initial);
	let mounted = $state(false);
	const current = $derived(value ?? (mounted ? undefined : defaultValue));
	const firstEnabled = $derived(options.find((option) => !option.disabled));
	const tabStop = $derived(
		options.find((option) => option.value === current && !option.disabled) ?? firstEnabled
	);
	let track = $state<HTMLDivElement>();
	let indicator = $state<HTMLSpanElement>();
	let ready = $state(false);
	let indicatorVisible = $state(false);
	let validated: HTMLInputElement | undefined;
	let resizeObserver: ResizeObserver | undefined;

	onMount(() => {
		if (value === undefined) value = defaultValue;
		mounted = true;
	});

	function watchReset(input: HTMLInputElement) {
		const destroy = onFormReset(input, () => {
			value = options.some((option) => option.value === resetValue) ? resetValue : undefined;
		});
		return { destroy };
	}

	function positionIndicator() {
		if (!track || !indicator) return;
		const selected = track.querySelector<HTMLInputElement>(
			':scope > label > input:checked'
		)?.parentElement;
		if (selected) {
			indicator.style.width = `${selected.offsetWidth}px`;
			indicator.style.height = `${selected.offsetHeight}px`;
			indicator.style.transform = `translate(${selected.offsetLeft}px, ${selected.offsetTop}px)`;
		}
		indicatorVisible = !!selected;
		ready = true;
	}

	function observeLayout(node: HTMLElement) {
		const observer = (resizeObserver ??= new ResizeObserver(positionIndicator));
		observer.observe(node);
		return { destroy: () => observer.unobserve(node) };
	}

	$effect(() => {
		void current;
		void options;
		positionIndicator();
	});

	// Use the first enabled option to validate unnamed groups as a single control.
	$effect(() => {
		const first = track?.querySelector<HTMLInputElement>(':scope > label > input:enabled');
		validated?.setCustomValidity('');
		validated = !name && required && !disabled && firstEnabled ? (first ?? undefined) : undefined;
		validated?.setCustomValidity(
			options.some((option) => option.value === current) ? '' : i18n.text('Select an option.')
		);
	});

	function onKeydown(event: KeyboardEvent) {
		const { key } = event;
		if (
			event.defaultPrevented ||
			event.altKey ||
			event.ctrlKey ||
			event.metaKey ||
			!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(key)
		)
			return;

		const radios = Array.from(
			track?.querySelectorAll<HTMLInputElement>(':scope > label > input:enabled') ?? []
		);
		if (!radios.length) return;
		let direction = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
		if ((key === 'ArrowLeft' || key === 'ArrowRight') && track?.matches(':dir(rtl)'))
			direction *= -1;
		const index = radios.indexOf(event.currentTarget as HTMLInputElement);
		const next =
			key === 'Home'
				? radios[0]
				: key === 'End'
					? radios.at(-1)!
					: radios[(index + direction + radios.length) % radios.length];
		event.preventDefault();
		next.focus();
		next.click();
	}
</script>

<div
	class="sl-segmented-control {klass}"
	class:ready
	role="radiogroup"
	aria-label={label ?? i18n.text('Options')}
	aria-required={required || undefined}
	aria-disabled={disabled || undefined}
	bind:this={track}
	use:observeLayout
>
	<span class="indicator" class:visible={indicatorVisible} aria-hidden="true" bind:this={indicator}
	></span>
	{#each options as option (option.value)}
		<label use:observeLayout>
			<input
				type="radio"
				{name}
				{form}
				required={required && !!name}
				value={String(option.value)}
				checked={current === option.value}
				defaultChecked={resetValue === option.value}
				tabindex={option === tabStop ? 0 : -1}
				disabled={disabled || option.disabled}
				onkeydown={onKeydown}
				onchange={(event) => {
					if (!event.currentTarget.checked) return;
					value = option.value;
					onchange?.(option.value);
				}}
			/>
			<span class="label">{option.label}</span>
		</label>
	{/each}
</div>
<input type="hidden" {form} use:watchReset />

<style lang="sass">
.sl-segmented-control
	--_track-radius: var(--segmented-control-radius, calc(var(--border-radius) * 1.8))
	--_indicator-radius: max(2px, calc(var(--_track-radius) - 4px))
	--_selected-background: var(--segmented-control-selected-background, color-mix(in srgb, var(--accent) 15%, var(--sl-surface)))
	--_selected-border: var(--segmented-control-selected-border, color-mix(in srgb, var(--accent) 40%, var(--input-border-color)))
	position: relative
	isolation: isolate
	display: inline-grid
	box-sizing: border-box
	grid-auto-flow: column
	grid-auto-columns: minmax(0, 1fr)
	gap: 2px
	inline-size: var(--segmented-control-width, max-content)
	min-inline-size: 0
	max-inline-size: 100%
	padding: 3px
	border: 1px solid var(--input-border-color)
	border-radius: var(--_track-radius)
	background-color: var(--segmented-control-background, var(--box-background-color))
	vertical-align: middle

.indicator
	position: absolute
	top: 0
	left: 0
	z-index: -1
	pointer-events: none
	opacity: 0
	box-shadow: 0 1px 2px #0002, inset 0 0 0 1px var(--_selected-border)
	border-radius: var(--_indicator-radius)
	background-color: var(--_selected-background)

	&.visible
		opacity: 1

@media (prefers-reduced-motion: no-preference)
	.ready .indicator
		transition-property: transform, width, height, opacity
		transition-duration: calc(var(--sl-settle) * var(--sl-duration))
		transition-timing-function: var(--sl-ease)

label
	position: relative
	display: grid
	align-items: center
	min-inline-size: 0
	box-sizing: border-box
	min-block-size: calc(var(--sl-control-height) - 8px)
	padding: .125rem min(2vi, max(.625rem, var(--spacing-f2)))
	border-radius: var(--_indicator-radius)
	color: var(--hint-color)
	text-align: center
	font-size: var(--button-font-size, .875rem)
	font-weight: 600
	line-height: 1.3
	cursor: pointer

	&:has(:checked), &:has(:enabled):hover
		color: var(--text-color)

	&:has(:disabled)
		cursor: not-allowed
		opacity: var(--sl-disabled-opacity)

	&:active:has(:enabled)
		background-color: var(--sl-pressed)

	&:has(:focus-visible)
		outline: var(--sl-focus-ring, 2px solid var(--accent))
		outline-offset: -2px

	@media (pointer: coarse)
		min-block-size: var(--sl-touch-target, 2.75rem)
		touch-action: manipulation

	@media (prefers-reduced-motion: no-preference)
		transition: color var(--sl-duration, 150ms) var(--sl-ease, ease-out)

@media (forced-colors: none)
	.sl-segmented-control:not(.ready) label:has(:checked)
		background-color: var(--_selected-background)
		box-shadow: inset 0 0 0 1px var(--_selected-border)

.label
	overflow-wrap: anywhere

input[type="radio"]
	position: absolute
	inset: 0
	inline-size: 100%
	block-size: 100%
	margin: 0
	opacity: 0
	cursor: inherit

@media (forced-colors: active)
	.sl-segmented-control
		border-color: ButtonText

	.indicator
		display: none

	label:has(:checked)
		forced-color-adjust: none
		background-color: Highlight
		color: HighlightText

	label:has(:focus-visible)
		outline: 2px solid CanvasText
</style>

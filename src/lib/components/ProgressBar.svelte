<script lang="ts">
	import '../internal/track-colors.css';
	import { numberFormat } from '../internal/intl.ts';
	import { getLocale } from '../internal/locale.ts';
	interface Props {
		message?: string;
		hint?: string;
		progress?: number | 'indeterminate';
		total?: number;
		class?: string;
	}

	const i18n = getLocale();
	let {
		message = i18n.text('Loading...'),
		hint = '',
		progress = 0,
		total = 100,
		class: klass = ''
	}: Props = $props();

	const indeterminate = $derived(progress === 'indeterminate');
	const ratio = $derived(
		indeterminate || total <= 0 ? 0 : Math.min(Math.max((Number(progress) / total) * 100, 0), 100)
	);
	const formatter = $derived(numberFormat(i18n.locale, { style: 'percent' }));
	const percentage = $derived(indeterminate ? '' : formatter.format(ratio / 100));
</script>

<div class="sl-progressbar {klass}">
	{#if message || !indeterminate}
		<div class="sl-progressbar-head">
			{#if message}<span class="sl-progressbar-message">{message}</span>{/if}
			{#if !indeterminate}<span class="sl-progressbar-percent">{percentage}</span>{/if}
		</div>
	{/if}
	<div
		class="sl-progressbar-track"
		role="progressbar"
		aria-label={message || i18n.text('Progress')}
		aria-valuenow={indeterminate ? undefined : ratio}
	>
		<div
			class="sl-progressbar-fill"
			class:indeterminate
			style:transform={indeterminate ? undefined : `translateX(${ratio - 100}%)`}
		></div>
	</div>
	{#if hint}<div class="sl-progressbar-hint">{hint}</div>{/if}
</div>

<style lang="sass">
.sl-progressbar
	display: flex
	flex-direction: column
	gap: var(--spacing-f2)
	width: var(--progress-bar-width, 100%)
	min-width: 0
	overflow-wrap: anywhere

	.sl-progressbar-head
		display: flex
		align-items: baseline
		justify-content: space-between
		gap: var(--spacing)

	.sl-progressbar-percent
		flex: none
		font-variant-numeric: tabular-nums
		color: var(--hint-color)

	.sl-progressbar-track
		width: 100%
		height: var(--progress-bar-line-height, 6px)
		border-radius: 999px
		background-color: var(--progress-bar-background-color)
		overflow: hidden

		&:dir(rtl)
			direction: ltr
			scale: -1 1

	.sl-progressbar-fill
		height: 100%
		border-radius: inherit
		background-color: var(--progress-bar-progress-color, var(--accent))
		transition: transform calc(var(--sl-settle) * var(--sl-duration)) var(--sl-ease, ease)

		&.indeterminate
			width: 40%
			animation: sl-progress-indeterminate 1.4s ease-in-out infinite

	.sl-progressbar-hint
		font-size: var(--progress-bar-hint-font-size, calc(var(--font-size) * .8))
		color: var(--hint-color)

@keyframes sl-progress-indeterminate
	0%
		transform: translateX(-100%)
	100%
		transform: translateX(250%)

@media (prefers-reduced-motion: reduce)
	.sl-progressbar .sl-progressbar-fill
		transition: none

		&.indeterminate
			transform: translateX(75%)
			animation: none

@media (forced-colors: active)
	.sl-progressbar
		forced-color-adjust: none
		--progress-bar-background-color: Canvas
		--progress-bar-progress-color: Highlight
		--hint-color: CanvasText
		color: CanvasText

		.sl-progressbar-track
			outline: 1px solid CanvasText
</style>

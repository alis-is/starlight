<script lang="ts" module>
	export interface StatTrend {
		direction: 'up' | 'down' | 'flat';
		label: string;
		/** Use tone to describe whether the change is favorable. */
		tone?: 'positive' | 'negative' | 'neutral';
	}
</script>

<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { numberFormat } from '../internal/intl.ts';
	import { getLocale } from '../internal/locale.ts';

	interface Props extends Omit<HTMLAttributes<HTMLDListElement>, 'children'> {
		label: string;
		value: string | number;
		/** Intl formatting options for numeric values. */
		format?: Intl.NumberFormatOptions;
		trend?: StatTrend;
		description?: string;
	}

	let { label, value, format, trend, description, class: klass, ...rest }: Props = $props();
	const i18n = getLocale();
	const formatted = $derived(
		typeof value === 'number' ? numberFormat(i18n.locale, format).format(value) : value
	);
	const paths = { up: 'M8 13V3m-4 4 4-4 4 4', down: 'M8 3v10m-4-4 4 4 4-4', flat: 'M3 8h10' };
	const directions = { up: 'Up', down: 'Down', flat: 'Unchanged' };
</script>

<dl {...rest} class={['sl-stat', klass]}>
	<dt>{label}</dt>
	<dd>
		<div class="value">{formatted}</div>
		{#if trend}
			<div class="trend" data-tone={trend.tone ?? 'neutral'}>
				<svg
					viewBox="0 0 16 16"
					fill="none"
					stroke="currentColor"
					stroke-width="1.75"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<path d={paths[trend.direction]} />
				</svg>
				<span class="direction">{i18n.text(directions[trend.direction])}</span>
				<span>{trend.label}</span>
			</div>
		{/if}
		{#if description}<p>{description}</p>{/if}
	</dd>
</dl>

<style lang="sass">
.sl-stat
	display: grid
	gap: .375rem
	min-inline-size: 0
	margin: 0
	overflow-wrap: anywhere
	color: var(--text-color, currentColor)

dt, p
	color: var(--sl-muted, var(--hint-color, currentColor))
	font-size: .875em

dd
	display: grid
	justify-items: start
	gap: .375rem

dd, p
	margin: 0

.value
	font-size: var(--stat-value-size, 1.875em)
	font-weight: 650
	font-variant-numeric: tabular-nums
	line-height: 1.15

.trend
	display: inline-flex
	align-items: center
	gap: .25em
	font-size: .875em
	font-weight: 550
	color: var(--sl-muted, var(--hint-color, currentColor))

	&[data-tone="positive"]
		color: var(--success-color, currentColor)

	&[data-tone="negative"]
		color: var(--error-color, currentColor)

	svg
		flex: none
		inline-size: 1em
		block-size: 1em

.direction
	position: absolute
	inline-size: 1px
	block-size: 1px
	overflow: hidden
	clip-path: inset(50%)
	white-space: nowrap
</style>

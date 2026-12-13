<script lang="ts" module>
	export interface TimelineItem {
		id: string | number;
		title: string;
		description?: string;
		/** A date, date-only ISO string, or ISO timestamp. Timestamps without an offset use UTC. */
		time?: Date | string;
		status?: 'neutral' | 'accent' | 'success' | 'warning' | 'error';
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { parseDate } from '../internal/date-values.ts';
	import { dateTimeFormat } from '../internal/intl.ts';
	import { getLocale } from '../internal/locale.ts';

	interface Props extends Omit<HTMLAttributes<HTMLOListElement>, 'children'> {
		items: readonly TimelineItem[];
		/** Accessible name of the event list. */
		label?: string;
		/** Timestamp formatting options. The default time zone is UTC. Date-only strings keep their calendar day. */
		dateFormat?: Intl.DateTimeFormatOptions;
		/** Additional content after an event's description. */
		item?: Snippet<[TimelineItem]>;
	}

	let { items, label, dateFormat, item, class: klass, ...rest }: Props = $props();
	const i18n = getLocale();
	const dateTime = /^T\d{2}:\d{2}/;
	const utcOffset = /(?:Z|[+-]\d{2}:?\d{2})$/i;
	const statuses = {
		success: { label: 'Success', path: 'm3 6 2 2 4-4' },
		warning: { label: 'Warning', path: 'M6 3.5v3m0 2h.01' },
		error: { label: 'Error', path: 'm4 4 4 4m0-4L4 8' }
	} as const;

	const date = $derived(
		dateTimeFormat(i18n.locale, { ...(dateFormat ?? { dateStyle: 'medium' }), timeZone: 'UTC' })
	);
	const timestamp = $derived(
		dateTimeFormat(i18n.locale, {
			timeZone: 'UTC',
			...(dateFormat ?? { dateStyle: 'medium', timeStyle: 'short' })
		})
	);

	function timeFor(value: TimelineItem['time']) {
		if (value === undefined) return;
		let instant: Date;
		if (typeof value !== 'string') instant = value;
		else {
			const day = parseDate(value.slice(0, 10));
			if (!day) return;
			if (value.length === 10) return { machine: value, display: date.format(day) };
			if (!dateTime.test(value.slice(10))) return;
			instant = new Date(utcOffset.test(value) ? value : `${value}Z`);
		}

		if (!Number.isFinite(instant.getTime())) return;
		return { machine: instant.toISOString(), display: timestamp.format(instant) };
	}
</script>

<ol {...rest} class={['sl-timeline', klass]} role="list" aria-label={label ?? rest['aria-label']}>
	{#each items as event (event.id)}
		{@const time = timeFor(event.time)}
		{@const status =
			event.status === 'success' || event.status === 'warning' || event.status === 'error'
				? statuses[event.status]
				: undefined}
		<li class="event" data-status={event.status ?? 'neutral'}>
			<span class="marker" class:dot={!status} aria-hidden="true">
				{#if status}
					<svg
						viewBox="0 0 12 12"
						fill="none"
						stroke="currentColor"
						stroke-width="1.25"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<path d={status.path} />
					</svg>
				{/if}
			</span>
			<div class="content">
				<div class="summary">
					<p class="title">
						{event.title}
						{#if status}<span class="status">{i18n.text(status.label)}</span>{/if}
					</p>
					{#if time}<time datetime={time.machine}>{time.display}</time>{/if}
				</div>
				{#if event.description}<p class="description">{event.description}</p>{/if}
				{#if item}<div class="details">{@render item(event)}</div>{/if}
			</div>
		</li>
	{/each}
</ol>

<style lang="sass">
.sl-timeline
	--_marker-size: .875rem
	--_marker-offset: calc(.75rem - var(--_marker-size) / 2)
	--_gap: var(--timeline-gap, var(--spacing, 1rem))
	list-style: none
	margin: 0
	padding: 0
	color: var(--text-color, currentColor)

.event
	position: relative
	display: grid
	grid-template-columns: var(--_marker-size) minmax(0, 1fr)
	gap: var(--spacing-f2, .5rem)
	--_marker: var(--timeline-marker-color, var(--hint-color, currentColor))

	&:not(:last-child)
		padding-block-end: var(--_gap)

		&::before
			content: ""
			position: absolute
			inset-block: calc(var(--_marker-offset) + var(--_marker-size)) calc(-1 * var(--_marker-offset))
			inset-inline-start: calc((var(--_marker-size) - 1px) / 2)
			border-inline-start: 1px solid var(--sl-border, var(--frost-border-color, currentColor))

	&[data-status="accent"]
		--_marker: var(--accent, currentColor)

	&[data-status="success"]
		--_marker: var(--success-color, currentColor)

	&[data-status="warning"]
		--_marker: var(--warning-color, currentColor)

	&[data-status="error"]
		--_marker: var(--error-color, currentColor)

.marker
	display: grid
	box-sizing: border-box
	inline-size: var(--_marker-size)
	block-size: var(--_marker-size)
	margin-block-start: var(--_marker-offset)
	border-radius: 50%
	border: 1px solid currentColor
	color: var(--_marker)

	&.dot
		border-width: calc(var(--_marker-size) / 2)

	svg
		inline-size: 100%
		block-size: 100%

.summary
	display: flex
	align-items: baseline
	justify-content: space-between
	flex-wrap: wrap
	gap: .125rem var(--spacing, 1rem)

.title, .description
	margin: 0
	overflow-wrap: anywhere

.title
	font-weight: 600
	line-height: 1.5rem

time, .description
	color: var(--sl-muted, var(--hint-color, currentColor))
	font-size: .875em

time
	overflow-wrap: anywhere
	font-variant-numeric: tabular-nums

.description, .details
	margin-block-start: .25rem

.status
	position: absolute
	inline-size: 1px
	block-size: 1px
	overflow: hidden
	clip-path: inset(50%)
	white-space: nowrap

@media (forced-colors: active)
	.marker
		color: CanvasText
</style>

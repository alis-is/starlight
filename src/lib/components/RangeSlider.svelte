<script lang="ts">
	import '../internal/track-colors.css';
	import { numberFormat } from '../internal/intl.ts';
	import { untrack } from 'svelte';
	import FieldMessage from '../internal/FieldMessage.svelte';
	import { syncFormReset, syncValueDefault } from '../internal/form-reset.ts';
	import { getLocale } from '../internal/locale.ts';
	import { decimalPlaces } from '../internal/number-field.ts';
	import { validate } from '../internal/util.ts';
	import type { ValidationRules } from '../types.ts';

	type Range = [number, number];
	type Handle = 0 | 1;

	interface Props {
		id?: string;
		value?: Range;
		defaultValue?: Range;
		name?: string;
		/** Override the shared field name for the lower value. */
		minName?: string;
		/** Override the shared field name for the upper value. */
		maxName?: string;
		form?: string;
		min?: number;
		max?: number;
		step?: number;
		disabled?: boolean;
		invalid?: boolean;
		hint?: string;
		rules?: ValidationRules<Range>;
		label?: string;
		minLabel?: string;
		maxLabel?: string;
		showValue?: boolean;
		locale?: string;
		class?: string;
		'aria-describedby'?: string;
	}

	const uid = $props.id();
	const i18n = getLocale();
	let {
		id = uid,
		min = 0,
		max = 100,
		step = 1,
		defaultValue,
		value = $bindable(defaultValue),
		name,
		minName = name,
		maxName = name,
		form,
		disabled = false,
		invalid = false,
		hint = '',
		rules = [],
		label = '',
		minLabel = i18n.text('Minimum value'),
		maxLabel = i18n.text('Maximum value'),
		showValue = true,
		locale = i18n.locale,
		class: klass = '',
		'aria-describedby': describedBy
	}: Props = $props();

	const lower = $derived(Number.isFinite(min) ? min : 0);
	const upper = $derived(Math.max(lower, Number.isFinite(max) ? max : 100));
	const increment = $derived(Number.isFinite(step) && step > 0 ? step : 1);
	const values = $derived(normalize(value));
	const resetValues = $derived(normalize(defaultValue));
	const initial = untrack(() => values);
	const formatter = $derived(numberFormat(locale, { maximumFractionDigits: 20 }));
	const labelId = `${uid}-label`;
	const hintId = `${uid}-hint`;
	const error = $derived.by(() => {
		if (invalid) return hint || i18n.text('Enter a valid range.');
		const result = validate(values, rules);
		return result === true ? '' : result;
	});
	const description = $derived(
		[describedBy, (error || hint) && hintId].filter(Boolean).join(' ') || undefined
	);

	let inputs = $state<(HTMLInputElement | undefined)[]>([]);
	let rail: HTMLDivElement;
	let active = $state<Handle>();
	let drag: { id: number; handle: Handle; startedTogether: boolean } | undefined;

	$effect(() => {
		inputs[0]?.setCustomValidity(error);
	});

	function snap(next: number) {
		const places = Math.min(20, Math.max(decimalPlaces(lower), decimalPlaces(increment)));
		const lastStep = Math.floor(Number(((upper - lower) / increment).toPrecision(15)));
		const tick = Math.max(0, Math.min(lastStep, Math.round((next - lower) / increment)));
		return Math.max(lower, Math.min(upper, Number((lower + tick * increment).toFixed(places))));
	}

	function normalize(next?: Range): Range {
		const start = snap(next && Number.isFinite(next[0]) ? next[0] : lower);
		const end = snap(next && Number.isFinite(next[1]) ? next[1] : upper);
		return [Math.min(start, end), Math.max(start, end)];
	}

	function percent(next: number) {
		return upper === lower ? 0 : (100 * (next - lower)) / (upper - lower);
	}

	function update(handle: Handle, requested: number) {
		const next = snap(requested);
		const pair: Range =
			handle === 0
				? [Math.min(next, values[1]), values[1]]
				: [values[0], Math.max(next, values[0])];
		const control = inputs[handle];
		if (control) control.valueAsNumber = pair[handle];
		if (pair[0] !== values[0] || pair[1] !== values[1]) value = pair;
		inputs[0]?.setCustomValidity(error);
	}

	function pointerValue(event: PointerEvent) {
		const bounds = rail.getBoundingClientRect();
		const position = bounds.width ? (event.clientX - bounds.left) / bounds.width : 0;
		const ratio = getComputedStyle(rail).direction === 'rtl' ? 1 - position : position;
		return lower + ratio * (upper - lower);
	}

	function focusHandle(handle: Handle) {
		inputs[handle]?.focus({ preventScroll: true });
		active = handle;
	}

	function pointerDown(event: PointerEvent & { currentTarget: HTMLDivElement }) {
		if (disabled || event.button !== 0 || !event.isPrimary) return;
		const requested = pointerValue(event);
		const leftDistance = Math.abs(values[0] - requested);
		const rightDistance = Math.abs(values[1] - requested);
		const startedTogether = values[0] === values[1];
		const handle =
			startedTogether && requested !== values[0]
				? requested < values[0]
					? 0
					: 1
				: leftDistance === rightDistance
					? (active ?? 0)
					: leftDistance < rightDistance
						? 0
						: 1;
		drag = {
			id: event.pointerId,
			handle,
			startedTogether: startedTogether && snap(requested) === values[0]
		};
		event.currentTarget.setPointerCapture(event.pointerId);
		focusHandle(handle);
		update(handle, requested);
	}

	function pointerMove(event: PointerEvent) {
		if (disabled || drag?.id !== event.pointerId) return;
		const requested = pointerValue(event);
		if (drag.startedTogether) {
			const next = snap(requested);
			if (next !== values[0] || next !== values[1]) {
				const handle = next < values[0] ? 0 : 1;
				if (handle !== drag.handle) focusHandle(handle);
				drag.handle = handle;
				drag.startedTogether = false;
			}
		}
		update(drag.handle, requested);
	}

	function pointerEnd(event: PointerEvent) {
		if (drag?.id === event.pointerId) drag = undefined;
	}

	function reset(control: HTMLInputElement, handle: Handle) {
		value = resetValues;
		control.valueAsNumber = resetValues[handle];
	}
</script>

<div
	class="sl-field {klass}"
	class:disabled
	class:invalid={Boolean(error)}
	role="group"
	aria-labelledby={label ? labelId : undefined}
	lang={locale}
>
	<div class="sl-control range-control">
		{#if label || showValue}
			<div class="range-heading">
				{#if label}<span id={labelId} class="sl-field-label">{label}</span>{/if}
				{#if showValue}
					<span class="range-value" aria-hidden="true">{formatter.formatRange(...values)}</span>
				{/if}
			</div>
		{/if}
		<div
			class="range-interaction"
			role="presentation"
			style:--range-low={`${percent(values[0])}%`}
			style:--range-high={`${percent(values[1])}%`}
			data-active={active}
			class:disabled
			onpointerdown={pointerDown}
			onpointermove={pointerMove}
			onpointerup={pointerEnd}
			onpointercancel={pointerEnd}
			onlostpointercapture={pointerEnd}
		>
			{#snippet slider(handle: Handle)}
				<input
					id={handle === 0 ? id : `${id}-max`}
					class:range-low={handle === 0}
					class:range-high={handle === 1}
					type="range"
					name={handle === 0 ? minName : maxName}
					{form}
					min={lower}
					max={upper}
					step={increment}
					value={values[handle]}
					defaultValue={initial[handle]}
					use:syncFormReset={(control) => reset(control, handle)}
					use:syncValueDefault={resetValues[handle]}
					{disabled}
					aria-label={handle === 0 ? minLabel : maxLabel}
					aria-describedby={description}
					aria-invalid={Boolean(error)}
					aria-valuemin={handle === 0 ? lower : values[0]}
					aria-valuemax={handle === 0 ? values[1] : snap(upper)}
					aria-valuetext={formatter.format(values[handle])}
					onfocus={() => (active = handle)}
					oninput={(event) => update(handle, event.currentTarget.valueAsNumber)}
					bind:this={inputs[handle]}
				/>
			{/snippet}
			{@render slider(0)}
			{@render slider(1)}
			<div class="rail" bind:this={rail} aria-hidden="true">
				<span class="track"></span>
				<span class="interval"></span>
				<span class="thumb start"></span>
				<span class="thumb end"></span>
			</div>
		</div>
	</div>
	<FieldMessage id={hintId} message={error || hint} invalid={Boolean(error)} />
</div>

<style lang="sass">
.range-control
	display: grid
	align-content: center
	min-block-size: var(--sl-control-height, 2.75rem)

.range-heading
	display: flex
	flex-wrap: wrap
	gap: .25rem .75rem
	align-items: baseline
	justify-content: space-between

	.sl-field-label
		margin: 0

.range-value
	margin-inline-start: auto
	color: var(--input-text-color, var(--text-color))
	font-size: .875em
	font-weight: 600
	font-variant-numeric: tabular-nums

.range-interaction
	--thumb-size: var(--slider-thumb-size, 18px)
	--track-height: var(--slider-track-height, 5px)
	position: relative
	block-size: max(1.75rem, var(--thumb-size))
	cursor: pointer
	touch-action: pan-y pinch-zoom

	@media (pointer: coarse)
		block-size: var(--sl-touch-target, 44px)

	&.disabled
		cursor: default

	input
		position: absolute
		inset: 0
		inline-size: 100%
		block-size: 100%
		margin: 0
		opacity: 0
		pointer-events: none

.rail
	position: absolute
	inset: 0 calc(var(--thumb-size) / 2)
	pointer-events: none

.track, .interval
	position: absolute
	inset-block-start: 50%
	block-size: var(--track-height)
	border-radius: 999px
	translate: 0 -50%

.track
	inset-inline: 0
	background: var(--slider-track-color, var(--progress-bar-background-color))

.interval
	inset-inline: var(--range-low) calc(100% - var(--range-high))
	background: var(--accent)

.thumb
	position: absolute
	inset-block-start: 50%
	box-sizing: border-box
	inline-size: var(--thumb-size)
	block-size: var(--thumb-size)
	margin-inline-start: calc(var(--thumb-size) / -2)
	border: 2px solid var(--slider-thumb-border-color, var(--accent-contrast))
	border-radius: 50%
	background: var(--slider-thumb-color, var(--accent))
	translate: 0 -50%
	transition: scale var(--sl-duration) var(--sl-spring)

	&.start
		inset-inline-start: var(--range-low)

	&.end
		inset-inline-start: var(--range-high)

.range-low:focus-visible ~ .rail .start, .range-high:focus-visible ~ .rail .end
	z-index: 1
	outline: var(--sl-focus-ring)
	outline-offset: 2px

@media (prefers-reduced-motion: no-preference)
	.range-interaction:not(.disabled):active
		&[data-active="0"] .start, &[data-active="1"] .end
			z-index: 1
			scale: .87 1.1

@media (forced-colors: active)
	.rail
		forced-color-adjust: none
		--slider-track-color: CanvasText
		--accent: Highlight
		--slider-thumb-color: Highlight
		--slider-thumb-border-color: Canvas
		--sl-focus-ring: 2px solid Highlight
</style>

<script lang="ts">
	import '../internal/input.css';
	import { untrack } from 'svelte';
	import Chevron from '../la/icons/chevron-down-solid.svelte';
	import FieldMessage from '../internal/FieldMessage.svelte';
	import { syncFormReset, syncValueDefault } from '../internal/form-reset.ts';
	import { numberFormat } from '../internal/intl.ts';
	import { getLocale } from '../internal/locale.ts';
	import {
		formatColor,
		fromHsva,
		parseColor,
		toHex,
		toHsva,
		type ColorFormat,
		type Hsva
	} from '../internal/color-values.ts';
	import Button from './Button.svelte';
	import Popover from './Popover.svelte';
	import SegmentedControl from './SegmentedControl.svelte';

	interface Props {
		id?: string;
		label?: string;
		/** A CSS hex, RGB or HSL color, or an empty string. Edits emit uppercase hex, including alpha when present. */
		value?: string;
		defaultValue?: string;
		/** Notation used by the text field. The form value is always hexadecimal. */
		format?: ColorFormat;
		name?: string;
		form?: string;
		disabled?: boolean;
		readonly?: boolean;
		required?: boolean;
		invalid?: boolean;
		hint?: string;
		placeholder?: string;
		class?: string;
		'aria-describedby'?: string;
		onchange?: (value: string) => void;
	}

	const i18n = getLocale();
	const uid = $props.id();
	const hintId = `${uid}-hint`;
	const popupHintId = `${uid}-popup-hint`;
	const fallback = { hue: 0, saturation: 0, brightness: 1, alpha: 255 };
	const formats: { label: string; value: ColorFormat }[] = [
		{ label: 'HEX', value: 'hex' },
		{ label: 'RGB', value: 'rgb' },
		{ label: 'HSL', value: 'hsl' }
	];
	let {
		id = uid,
		label,
		defaultValue,
		value = $bindable(defaultValue ?? ''),
		format = $bindable('hex'),
		name,
		form,
		disabled = false,
		readonly = false,
		required = false,
		invalid = false,
		hint = '',
		placeholder,
		class: klass = '',
		'aria-describedby': describedBy,
		onchange
	}: Props = $props();

	const initial = untrack(() => value);
	const resetValue = $derived(defaultValue ?? initial);
	const fieldLabel = $derived(label ?? i18n.text('Color'));
	const popupLabel = $derived(i18n.text('Choose color'));
	const entryPlaceholder = $derived(placeholder ?? i18n.text('No color selected'));
	const percent = $derived(numberFormat(i18n.locale, { style: 'percent' }));
	const degrees = $derived(numberFormat(i18n.locale, { style: 'unit', unit: 'degree' }));
	let open = $state(false);
	let control = $state<HTMLInputElement>();
	let text = $state(untrack(() => display(value, format)));
	let color = $state<Hsva>(
		untrack(() => {
			const parsed = parseColor(value);
			return parsed ? toHsva(parsed) : { ...fallback };
		})
	);
	let touched = $state(false);
	let syncedValue = untrack(() => value);
	let syncedFormat = untrack(() => format);
	let pointer: number | undefined;

	const parsed = $derived(parseColor(text));
	const serialized = $derived(parsed ? toHex(parsed) : '');
	const error = $derived(
		disabled || readonly
			? ''
			: invalid
				? hint || i18n.text('Enter a valid color.')
				: !text.trim()
					? required
						? i18n.text('Enter a color.')
						: ''
					: parsed
						? ''
						: i18n.text('Enter a HEX, RGB, or HSL color.')
	);
	const showError = $derived(Boolean(touched && error));
	const isInvalid = $derived(invalid || showError);
	const message = $derived((showError && error) || hint);
	const description = $derived(
		[describedBy, message && hintId].filter(Boolean).join(' ') || undefined
	);
	const solidColor = $derived(toHex(fromHsva({ ...color, alpha: 255 })));
	const hue = $derived(Math.min(359, Math.round(color.hue)));
	const saturation = $derived(Math.round(color.saturation * 100));
	const brightness = $derived(Math.round(color.brightness * 100));
	const opacity = $derived(Math.round((color.alpha / 255) * 100));

	$effect.pre(() => {
		const nextValue = value;
		const nextFormat = format;
		if (nextValue !== syncedValue) {
			load(nextValue, nextFormat);
		} else if (nextFormat !== syncedFormat) {
			const rgb = untrack(() => parsed);
			if (rgb) text = formatColor(rgb, nextFormat);
		}
		syncedValue = nextValue;
		syncedFormat = nextFormat;
	});

	$effect(() => {
		if (disabled || readonly) open = false;
	});
	$effect(syncValidity);

	function display(next: string, notation: ColorFormat) {
		const rgb = parseColor(next);
		return rgb ? formatColor(rgb, notation) : next;
	}

	function load(next: string, notation: ColorFormat) {
		const rgb = parseColor(next);
		text = rgb ? formatColor(rgb, notation) : next;
		color = rgb ? toHsva(rgb) : { ...fallback };
		touched = false;
	}

	function syncValidity() {
		// Native required validation handles empty inputs. Whitespace needs a custom message.
		control?.setCustomValidity(text || invalid ? error : '');
	}

	function change(next: string) {
		const changed = value !== next;
		syncedValue = value = next;
		syncValidity();
		if (changed) onchange?.(next);
	}

	function edit(next: string) {
		text = next;
		const rgb = parseColor(next);
		if (rgb) {
			const channels = toHsva(rgb);
			if (!channels.saturation) channels.hue = color.hue;
			if (!channels.brightness) channels.saturation = color.saturation;
			color = channels;
		}
		change(rgb ? toHex(rgb) : '');
	}

	function adjust(channels: Partial<Hsva>) {
		color = { ...color, ...channels };
		const rgb = fromHsva(color);
		text = formatColor(rgb, format);
		change(toHex(rgb));
	}

	function finishInput() {
		touched = true;
		if (parsed) text = formatColor(parsed, format);
		else if (!text.trim()) text = '';
		syncValidity();
	}

	function reset() {
		syncedValue = value = resetValue;
		load(resetValue, format);
		open = false;
		syncValidity();
	}

	function openWithKey(event: KeyboardEvent, toggle: () => void) {
		if (
			event.key === 'ArrowDown' &&
			!event.isComposing &&
			!event.ctrlKey &&
			!event.metaKey &&
			!open &&
			!readonly &&
			!disabled
		) {
			event.preventDefault();
			toggle();
		}
	}

	function spectrumAt(event: PointerEvent) {
		const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const clamp = (fraction: number) => Math.min(1, Math.max(0, fraction));
		adjust({
			saturation: clamp((event.clientX - bounds.left) / bounds.width),
			brightness: clamp((bounds.bottom - event.clientY) / bounds.height)
		});
	}

	function startSpectrum(event: PointerEvent) {
		if (!event.isPrimary || event.button !== 0 || pointer !== undefined) return;
		event.preventDefault();
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		pointer = event.pointerId;
		spectrumAt(event);
	}
</script>

<div class="sl-field {klass}" class:disabled class:invalid={isInvalid}>
	{#if name}<input type="hidden" {name} {form} {disabled} value={serialized} />{/if}
	<Popover bind:open label={popupLabel} sheet onclose={() => (pointer = undefined)}>
		{#snippet trigger({ toggle, open, id: popupId })}
			<div class="sl-control sl-input color-control" class:expanded={open}>
				<label class="sl-field-label" for={id}>{fieldLabel}</label>
				<div class="value-row">
					<span
						class="swatch"
						class:empty={!serialized}
						style:--sample={serialized || 'transparent'}
						aria-hidden="true"
					></span>
					<input
						{id}
						{form}
						{disabled}
						{readonly}
						{required}
						type="text"
						autocomplete="off"
						autocapitalize="off"
						spellcheck={false}
						placeholder={entryPlaceholder}
						dir="ltr"
						aria-invalid={isInvalid}
						aria-describedby={description}
						value={text}
						bind:this={control}
						use:syncValueDefault={display(resetValue, format)}
						use:syncFormReset={reset}
						oninput={(event) => edit(event.currentTarget.value)}
						onblur={finishInput}
						oninvalid={() => (touched = true)}
						onkeydown={(event) => openWithKey(event, toggle)}
					/>
					<button
						class="picker-trigger"
						type="button"
						aria-label={popupLabel}
						aria-haspopup="dialog"
						aria-expanded={open}
						aria-controls={open ? popupId : undefined}
						disabled={disabled || readonly}
						onclick={toggle}
					>
						<span aria-hidden="true"><Chevron /></span>
					</button>
				</div>
			</div>
		{/snippet}

		{#snippet children({ close })}
			<div class="color-panel" style:--solid-color={solidColor}>
				<div
					class="spectrum"
					role="presentation"
					dir="ltr"
					style:--hue={`hsl(${color.hue} 100% 50%)`}
					style:--saturation={`${color.saturation * 100}%`}
					style:--top={`${(1 - color.brightness) * 100}%`}
					ontouchstartcapture={(event) => event.stopPropagation()}
					onpointerdown={startSpectrum}
					onpointermove={(event) => {
						if (event.pointerId === pointer) spectrumAt(event);
					}}
					onlostpointercapture={() => (pointer = undefined)}
				>
					<input
						class="axis saturation"
						type="range"
						min="0"
						max="100"
						value={saturation}
						aria-label={i18n.text('Saturation')}
						aria-valuetext={percent.format(saturation / 100)}
						oninput={(event) => adjust({ saturation: event.currentTarget.valueAsNumber / 100 })}
					/>
					<input
						class="axis brightness"
						type="range"
						min="0"
						max="100"
						value={brightness}
						aria-label={i18n.text('Brightness')}
						aria-valuetext={percent.format(brightness / 100)}
						oninput={(event) => adjust({ brightness: event.currentTarget.valueAsNumber / 100 })}
					/>
					<span class="spectrum-marker" aria-hidden="true"></span>
					<span class="axis-readout saturation-readout" aria-hidden="true">
						{i18n.text('Saturation')} · {percent.format(saturation / 100)}
					</span>
					<span class="axis-readout brightness-readout" aria-hidden="true">
						{i18n.text('Brightness')} · {percent.format(brightness / 100)}
					</span>
				</div>

				<div class="color-sliders">
					<label class="color-slider">
						<span>{i18n.text('Hue')}</span>
						<span class="slider-number" aria-hidden="true">{degrees.format(hue)}</span>
						<input
							class="hue-track"
							type="range"
							min="0"
							max="359"
							dir="ltr"
							value={hue}
							aria-valuetext={degrees.format(hue)}
							oninput={(event) => adjust({ hue: event.currentTarget.valueAsNumber })}
						/>
					</label>

					<label class="color-slider">
						<span>{i18n.text('Opacity')}</span>
						<span class="slider-number" aria-hidden="true">{percent.format(opacity / 100)}</span>
						<input
							class="opacity-track"
							type="range"
							min="0"
							max="100"
							dir="ltr"
							value={opacity}
							aria-valuetext={percent.format(opacity / 100)}
							oninput={(event) =>
								adjust({ alpha: Math.round((event.currentTarget.valueAsNumber * 255) / 100) })}
						/>
					</label>
				</div>

				<div class="color-entry">
					<SegmentedControl
						options={formats}
						value={format}
						label={i18n.text('Color format')}
						onchange={(notation) => (format = notation)}
						--segmented-control-width="100%"
					/>
					<div class="entry-actions">
						<input
							class="sl-control"
							type="text"
							autocomplete="off"
							autocapitalize="off"
							spellcheck={false}
							placeholder={entryPlaceholder}
							dir="ltr"
							aria-label={i18n.text('Color value')}
							aria-invalid={isInvalid}
							aria-describedby={showError ? popupHintId : undefined}
							value={text}
							oninput={(event) => edit(event.currentTarget.value)}
							onblur={finishInput}
							onkeydown={(event) => {
								if (event.key !== 'Enter' || event.isComposing) return;
								event.preventDefault();
								finishInput();
								if (!error) close();
							}}
						/>
						<Button
							label={i18n.text('Done')}
							type="button"
							onclick={close}
							--button-width="auto"
							--button-background-image="none"
							--button-hover-background-image="none"
						/>
					</div>
					{#if showError}
						<div class="popup-error" id={popupHintId} aria-live="polite">{error}</div>
					{/if}
				</div>
			</div>
		{/snippet}
	</Popover>
	<FieldMessage id={hintId} {message} invalid={isInvalid} />
</div>

<style lang="sass">
.sl-field
	--color-checkers: conic-gradient(#d9dce2 25%, #f5f6f8 0 50%, #d9dce2 0 75%, #f5f6f8 0)

.color-control.sl-input
	display: block
	padding: var(--input-vertical-spacing) var(--input-horizontal-spacing)
	background-image: none

	&.expanded
		background-color: var(--input-background-highlight-color)
		border-color: var(--input-focus-color, var(--accent))
		box-shadow: 0 0 0 2px var(--input-focus-ring-color, color-mix(in srgb, var(--input-focus-color, var(--accent)) 16%, transparent))

	.sl-field-label
		margin-block-end: var(--input-label-gap, .125rem)
		line-height: 1.25
		cursor: text

.value-row
	display: flex
	align-items: center
	gap: .5rem

	input
		flex: 1
		inline-size: 0
		text-align: start

.value-row input, .entry-actions input
	font-variant-numeric: tabular-nums

.swatch
	box-sizing: border-box
	flex: none
	inline-size: 1.125rem
	block-size: 1.125rem
	border: 1px solid var(--sl-border)
	border-radius: .25rem
	background: linear-gradient(var(--sample), var(--sample)), var(--color-checkers) 0 0 / 8px 8px
	forced-color-adjust: none

	&.empty
		background: transparent
		border-color: var(--sl-muted, var(--hint-color))

.picker-trigger
	display: grid
	place-items: center
	flex: none
	inline-size: max(1.75rem, 1.75em)
	block-size: max(1.75rem, 1.75em)
	margin-block: -.125rem
	margin-inline: 0 -.25rem
	padding: 0
	border: 0
	border-radius: calc(var(--input-border-radius) * .75)
	background: transparent
	color: var(--sl-muted, var(--hint-color))
	font: inherit
	cursor: pointer
	touch-action: manipulation

	&:hover:enabled, &[aria-expanded="true"]
		background: var(--accent-soft)
		color: var(--accent)

	&:enabled:active
		background-color: var(--sl-pressed)

	&:disabled
		opacity: var(--sl-disabled-opacity)
		cursor: default

	span
		display: grid

	:global(svg)
		inline-size: .9em
		fill: currentColor

	@media (pointer: coarse)
		inline-size: var(--sl-touch-target, 2.75rem)
		block-size: var(--sl-touch-target, 2.75rem)

.color-panel
	display: grid
	gap: .875rem
	box-sizing: border-box
	inline-size: min(20rem, calc(100dvw - 3rem))
	max-inline-size: 100%
	margin-inline: auto

.spectrum
	position: relative
	block-size: clamp(6.5rem, 23dvh, 10.25rem)
	border-radius: var(--input-border-radius)
	background: linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), var(--hue)
	box-shadow: inset 0 0 0 1px #0002
	cursor: crosshair
	touch-action: none
	forced-color-adjust: none

.spectrum-marker
	position: absolute
	top: clamp(.5rem, var(--top), calc(100% - .5rem))
	left: clamp(.5rem, var(--saturation), calc(100% - .5rem))
	inline-size: .875rem
	block-size: .875rem
	border: 2px solid #fff
	border-radius: 50%
	background: var(--solid-color)
	box-shadow: 0 0 0 1px #0009
	translate: -50% -50%
	pointer-events: none

.axis
	position: absolute
	inline-size: 1px
	block-size: 1px
	margin: 0
	opacity: 0
	pointer-events: none

.axis-readout
	position: absolute
	inset-block-end: .375rem
	inset-inline-start: .375rem
	max-inline-size: calc(100% - .75rem)
	padding: .125rem .375rem
	border-radius: .25rem
	background: var(--sl-raised)
	color: var(--text-color)
	font-size: .75rem
	visibility: hidden
	pointer-events: none

.spectrum:has(.axis:focus-visible), .picker-trigger:focus-visible, .color-slider input:focus-visible
	outline: var(--sl-focus-ring, 2px solid var(--accent))
	outline-offset: 2px

.saturation:focus-visible ~ .saturation-readout, .brightness:focus-visible ~ .brightness-readout
	visibility: visible

.color-sliders
	display: grid
	gap: .625rem

.color-slider
	display: grid
	grid-template-columns: 1fr auto
	align-items: center
	gap: .25rem
	font-size: .8125rem
	font-weight: 600

	input
		appearance: none
		display: block
		grid-column: 1 / -1
		inline-size: 100%
		block-size: 1rem
		margin: 0
		border: 0
		border-radius: .5rem
		box-shadow: inset 0 0 0 1px #0002
		cursor: pointer
		forced-color-adjust: none

		@media (pointer: coarse)
			box-sizing: border-box
			block-size: var(--sl-touch-target, 2.75rem)
			padding-block: .875rem
			background-clip: content-box
			box-shadow: none
			touch-action: pan-y

		&::-webkit-slider-thumb
			appearance: none
			inline-size: 1rem
			block-size: 1rem
			border: 2px solid #fff
			border-radius: 50%
			background: #fff
			box-shadow: 0 0 0 1px #000a, 0 1px 3px #0005

		&::-moz-range-thumb
			box-sizing: border-box
			inline-size: 1rem
			block-size: 1rem
			border: 2px solid #fff
			border-radius: 50%
			background: #fff
			box-shadow: 0 0 0 1px #000a, 0 1px 3px #0005

.slider-number
	color: var(--sl-muted, var(--hint-color))
	font-weight: 500
	font-variant-numeric: tabular-nums

.hue-track
	background: linear-gradient(to right, red, yellow, lime, cyan, blue, magenta, red)

.opacity-track
	background: linear-gradient(to right, transparent, var(--solid-color)), var(--color-checkers) 0 0 / 8px 8px

.color-entry
	display: grid
	gap: .5rem
	padding-block-start: .875rem
	border-block-start: 1px solid var(--sl-border)

.entry-actions
	display: grid
	grid-template-columns: minmax(0, 1fr) auto
	gap: .5rem

	input
		font-size: .875rem

		@media (pointer: coarse)
			font-size: 1rem

		&[aria-invalid="true"]
			--input-focus-color: var(--error-color)
			border-color: var(--error-color)

.popup-error
	color: color-mix(in srgb, var(--error-color) 75%, var(--text-color))
	font-size: .8125rem

@media (forced-colors: active)
	.spectrum:has(.axis:focus-visible), .picker-trigger:focus-visible, .color-slider input:focus-visible
		outline-color: Highlight

	.axis-readout
		background: Canvas
		color: CanvasText
</style>

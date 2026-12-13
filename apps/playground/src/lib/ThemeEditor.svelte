<script lang="ts">
	import { Button } from '@alis-is/starlight';

	let {
		css = $bindable(''),
		density = $bindable(''),
		settings = $bindable()
	}: {
		css?: string;
		density?: string;
		settings: {
			accent: string;
			accentDraft?: string;
			radius: string;
			fontFamily: string;
			fontSize: string;
		};
	} = $props();
	const id = $props.id();
	const defaultAccent = '#94b5f6';
	let anchor: HTMLDivElement;
	let panel: HTMLDivElement;
	let output: HTMLTextAreaElement;
	let open = $state(false);
	let inheritedAccent = $state(defaultAccent);
	let feedback = $state<{ text: string; status: 'copied' | 'selected' }>();

	function normalizeHex(value: string) {
		const hex = value.trim().replace(/^#/, '').toLowerCase();
		if (/^[a-f0-9]{6}$/.test(hex)) return `#${hex}`;
		if (/^[a-f0-9]{3}$/.test(hex)) return `#${[...hex].map((digit) => digit + digit).join('')}`;
		return '';
	}

	function accentContrast(hex: string) {
		const [red, green, blue] = [1, 3, 5].map((offset) => {
			const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
			return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
		});
		return red * 0.2126 + green * 0.7152 + blue * 0.0722 > 0.179 ? '#000000' : '#ffffff';
	}

	const invalidAccent = $derived(
		settings.accentDraft !== undefined && !normalizeHex(settings.accentDraft)
	);

	function updateAccent(value: string) {
		settings.accentDraft = value;
		const hex = normalizeHex(value);
		if (hex) settings.accent = hex;
	}

	const declarations = $derived([
		// Custom properties resolve their var() references before they are inherited.
		// Declare the dependent tokens at the same boundary as their overrides.
		...(settings.accent
			? [
					`--accent: ${settings.accent}`,
					'--accent-strong: var(--accent)',
					'--accent-soft: color-mix(in srgb, var(--accent) 16%, transparent)',
					`--accent-contrast: ${accentContrast(settings.accent)}`,
					'--sl-focus-ring: 2px solid var(--accent)',
					'--button-background-color: var(--accent-strong)',
					'--button-hover-background-color: color-mix(in srgb, var(--button-background-color) 90%, var(--text-color))',
					'--button-text-color: var(--accent-contrast)',
					'--button-hover-text-color: var(--accent-contrast)'
				]
			: []),
		...(settings.radius
			? [
					`--border-radius: ${settings.radius}`,
					'--input-border-radius: var(--border-radius)',
					'--nav-menu-border-radius: var(--border-radius)'
				]
			: []),
		...(settings.fontFamily ? [`font-family: ${settings.fontFamily}`] : []),
		...(settings.fontSize
			? [
					`--font-size: ${settings.fontSize}`,
					'font-size: var(--font-size)',
					'--button-font-size: calc(var(--font-size) * .875)',
					'--input-label-font-size: calc(var(--font-size) * .8125)',
					'--input-hint-font-size: calc(var(--font-size) * .8)',
					'--progress-bar-hint-font-size: calc(var(--font-size) * .8)',
					'--nav-menu-font-size: calc(var(--font-size) * .9375)'
				]
			: [])
	]);

	$effect(() => {
		css = declarations.length ? `${declarations.join('; ')};` : '';
	});

	const exportCss = $derived.by(() => {
		if (!declarations.length && !density) return '';
		const attribute = density ? ` data-sl-density="${density}"` : '';
		const template = `/* Theme container: <div data-sl-theme${attribute}> */`;
		const rule = declarations.map((declaration) => `  ${declaration};`).join('\n');
		return rule ? `${template}\n[data-sl-theme] {\n${rule}\n}` : template;
	});
	const copyStatus = $derived(feedback?.text === exportCss ? feedback.status : undefined);

	function reset() {
		settings.accent = '';
		settings.accentDraft = undefined;
		settings.radius = '';
		density = '';
		settings.fontFamily = '';
		settings.fontSize = '';
		feedback = undefined;
	}

	async function copyCss() {
		const text = exportCss;
		try {
			await navigator.clipboard.writeText(text);
			feedback = { text, status: 'copied' };
		} catch {
			if (exportCss !== text || !open) return;
			output.focus();
			output.select();
			feedback = { text, status: 'selected' };
		}
	}

	function positionPanel() {
		if (!open) return;
		const gap = 8;
		const viewport = window.visualViewport;
		const left = (viewport?.offsetLeft ?? 0) + gap;
		const top = (viewport?.offsetTop ?? 0) + gap;
		const right = left + (viewport?.width ?? window.innerWidth) - gap * 2;
		const bottom = top + (viewport?.height ?? window.innerHeight) - gap * 2;
		const trigger = anchor.getBoundingClientRect();
		panel.style.maxWidth = `${right - left}px`;
		const below = bottom - Math.max(trigger.bottom + gap, top);
		const above = Math.min(trigger.top - gap, bottom) - top;
		const height = panel.scrollHeight + 2;
		const alignAbove = height > below && above > below;
		const available = Math.max(0, alignAbove ? above : below);
		panel.style.maxHeight = `${available}px`;
		panel.style.left = `${Math.max(left, Math.min(trigger.right, right) - panel.offsetWidth)}px`;
		panel.style.top = `${alignAbove ? top + available - panel.offsetHeight : bottom - available}px`;
	}

	function togglePanel(event: ToggleEvent) {
		open = event.newState === 'open';
		if (!open) return;
		inheritedAccent =
			normalizeHex(getComputedStyle(anchor).getPropertyValue('--accent')) || defaultAccent;
		positionPanel();
		panel.focus({ preventScroll: true });
	}

	$effect(() => {
		if (!open) return;
		const observer = new ResizeObserver(positionPanel);
		observer.observe(panel);
		const viewport = window.visualViewport;
		viewport?.addEventListener('resize', positionPanel);
		viewport?.addEventListener('scroll', positionPanel);
		return () => {
			observer.disconnect();
			viewport?.removeEventListener('resize', positionPanel);
			viewport?.removeEventListener('scroll', positionPanel);
		};
	});
</script>

<svelte:window onresize={positionPanel} onscroll={positionPanel} />

<div class="theme-trigger" bind:this={anchor}>
	<Button
		type="button"
		variant="secondary"
		aria-label="Theme"
		popovertarget={id}
		aria-expanded={open}
		aria-haspopup="dialog"
	>
		<span class="trigger-label">
			<span class="swatch" aria-hidden="true" style:background={settings.accent || 'var(--accent)'}
			></span>
			<span class="theme-name">Theme</span>
		</span>
	</Button>
</div>

<div
	class="theme-panel"
	{id}
	bind:this={panel}
	popover="auto"
	role="dialog"
	aria-labelledby={`${id}-title`}
	tabindex="-1"
	ontoggle={togglePanel}
>
	<header>
		<h2 id={`${id}-title`}>Preview theme</h2>
		<Button
			type="button"
			variant="ghost"
			label="Reset theme"
			disabled={!exportCss && settings.accentDraft === undefined}
			onclick={reset}
		/>
	</header>

	<div class="fields">
		<div class="accent-field">
			<label for={`${id}-hex`}>Accent</label>
			<div class="accent-values">
				<input
					type="color"
					aria-label="Accent color picker"
					value={settings.accent || inheritedAccent}
					oninput={(event) => updateAccent(event.currentTarget.value)}
				/>
				<input
					id={`${id}-hex`}
					class="hex"
					value={settings.accentDraft ?? inheritedAccent}
					aria-invalid={invalidAccent}
					aria-describedby={invalidAccent ? `${id}-hex-error` : undefined}
					spellcheck="false"
					maxlength={7}
					oninput={(event) => updateAccent(event.currentTarget.value)}
				/>
			</div>
			{#if invalidAccent}<small id={`${id}-hex-error`}>Enter 3 or 6 hex digits.</small>{/if}
		</div>
		<label>
			Corner radius
			<select bind:value={settings.radius}>
				<option value="">Theme default</option>
				<option value="0px">Square · 0 px</option>
				<option value="4px">Subtle · 4 px</option>
				<option value="12px">Rounded · 12 px</option>
				<option value="24px">Round · 24 px</option>
			</select>
		</label>
		<label>
			Density
			<select bind:value={density}>
				<option value="">Theme default</option>
				<option value="comfortable">Comfortable</option>
				<option value="compact">Compact</option>
			</select>
		</label>
		<label>
			Font family
			<select bind:value={settings.fontFamily}>
				<option value="">Theme default</option>
				<option value="system-ui, sans-serif">System sans</option>
				<option value="Georgia, serif">Georgia</option>
				<option value="ui-monospace, monospace">Monospace</option>
			</select>
		</label>
		<label>
			Font size
			<select bind:value={settings.fontSize}>
				<option value="">Theme default</option>
				<option value="0.875rem">Small · 14 px</option>
				<option value="1.125rem">Large · 18 px</option>
				<option value="1.25rem">Larger · 20 px</option>
			</select>
		</label>
	</div>

	<div class="export">
		<div class="export-bar">
			<label for={`${id}-css`}>Theme CSS</label>
			<Button
				type="button"
				variant="secondary"
				label={copyStatus === 'copied' ? 'CSS copied' : 'Copy CSS'}
				disabled={!exportCss}
				onclick={copyCss}
			/>
		</div>
		<textarea
			id={`${id}-css`}
			bind:this={output}
			readonly
			rows="3"
			value={exportCss}
			placeholder="Change a setting to generate CSS."></textarea>
		<div aria-live="polite" class="copy-feedback">
			{#if copyStatus === 'selected'}CSS selected. Use your device’s Copy command.{/if}
			{#if copyStatus === 'copied'}<span class="sr-only">Theme CSS copied.</span>{/if}
		</div>
	</div>
</div>

<style lang="sass">
.theme-trigger, .theme-panel
	--button-width: auto

.trigger-label
	display: inline-flex
	align-items: center
	gap: .5em

@media (min-width: 345px) and (max-width: 410px)
	.theme-name
		display: none
	.theme-trigger
		--button-horizontal-spacing: .875em

.swatch
	inline-size: .75em
	block-size: .75em
	border: 1px solid color-mix(in srgb, var(--text-color) 30%, transparent)
	border-radius: 50%

.theme-panel
	position: fixed
	inset: 0 auto auto 0
	margin: 0
	box-sizing: border-box
	inline-size: min(22rem, calc(100dvw - 1rem))
	max-block-size: calc(100dvh - 1rem)
	padding: 1rem
	border: 1px solid var(--frost-border-color)
	border-radius: calc(var(--border-radius) + 4px)
	box-shadow: var(--menu-box-shadow)
	background: var(--card-background-color)
	color: var(--text-color)
	outline: none
	overflow: auto
	overscroll-behavior: contain
	font-size: .875rem

header, .export-bar
	display: flex
	align-items: center
	justify-content: space-between
	gap: .5rem

header h2
	margin: 0
	font-size: 1rem
	font-weight: 600

.fields
	display: grid
	grid-template-columns: repeat(2, minmax(0, 1fr))
	gap: .75rem
	margin-block: .75rem 1rem

.fields label, .accent-field
	display: grid
	gap: .25rem
	min-width: 0

label
	font-weight: 600

.accent-field
	grid-column: 1 / -1

.accent-values
	display: grid
	grid-template-columns: 2.75rem minmax(0, 1fr)
	gap: .5rem

input, select, textarea
	box-sizing: border-box
	width: 100%
	min-width: 0
	padding: .4rem .55rem
	border: 1px solid var(--input-border-color)
	border-radius: var(--border-radius)
	background: var(--input-background-color)
	color: var(--text-color)
	font: inherit

	&:focus-visible
		outline: var(--sl-focus-ring)
		outline-offset: 2px

	@media (pointer: coarse)
		min-block-size: var(--sl-touch-target)
		font-size: 1rem

input[type="color"]
	cursor: pointer
	height: 100%
	padding: 4px

	&::-webkit-color-swatch-wrapper
		padding: 0

	&::-webkit-color-swatch
		border: 0
		border-radius: calc(var(--border-radius) / 2)

	&::-moz-color-swatch
		border: 0
		border-radius: calc(var(--border-radius) / 2)

.hex, textarea
	font-family: ui-monospace, monospace

.hex[aria-invalid="true"]
	border-color: var(--error-color)

small
	color: var(--error-color)

.export
	display: grid
	gap: .5rem
	padding-top: .75rem
	border-top: 1px solid var(--frost-border-color)

textarea
	resize: none
	background: var(--box-background-color)
	font-size: .75rem
	line-height: 1.5

	&::placeholder
		color: var(--hint-color)

.copy-feedback
	color: var(--hint-color)
	font-size: .8rem

	&:empty
		display: none

.sr-only
	position: absolute
	clip-path: inset(50%)
	inline-size: 1px
	block-size: 1px
	overflow: hidden
	white-space: nowrap
</style>

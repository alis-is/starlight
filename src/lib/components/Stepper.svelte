<script lang="ts" generics="T extends string | number">
	import '../internal/panel-motion.css';
	import { panelMotion } from '../internal/panel-motion.ts';
	import { onMount, tick, type Snippet } from 'svelte';
	import { getLocale } from '../internal/locale.ts';

	type Step = { label: string; value: T; description?: string; disabled?: boolean };
	type Panel = {
		step: Step;
		index: number;
		next: () => void;
		back: () => void;
		canNext: boolean;
		canBack: boolean;
	};

	interface Props {
		steps: Step[];
		value?: T;
		label?: string;
		completed?: T[];
		interactive?: boolean;
		linear?: boolean;
		orientation?: 'horizontal' | 'vertical';
		onchange?: (value: T) => void;
		panel?: Snippet<[Panel]>;
		class?: string;
	}

	let {
		steps,
		value = $bindable(),
		label,
		completed,
		interactive = false,
		linear = true,
		orientation = 'horizontal',
		onchange,
		panel,
		class: klass = ''
	}: Props = $props();

	const i18n = getLocale();
	const id = $props.id();
	const current = $derived(
		steps.find((step) => step.value === value) ?? steps.find((step) => !step.disabled)
	);
	const activeIndex = $derived(current ? steps.indexOf(current) : -1);
	const nextStep = $derived(steps.find((step, index) => index > activeIndex && !step.disabled));
	const previousStep = $derived(
		steps.findLast((step, index) => index < activeIndex && !step.disabled)
	);
	let panelElement = $state<HTMLDivElement>();

	onMount(() => {
		if (value === undefined) value = current?.value;
	});

	function select(step: Step) {
		if (step.disabled || step.value === current?.value) return;
		value = step.value;
		onchange?.(value);
	}

	async function navigate(step: Step | undefined) {
		if (!step) return;
		select(step);
		await tick();
		if (current?.value === step.value) panelElement?.focus({ preventScroll: true });
	}
</script>

<div class="sl-stepper {klass}">
	<!-- Safari drops list semantics when list-style is none. -->
	<ol class="step-list {orientation}" role="list" aria-label={label ?? i18n.text('Steps')}>
		{#each steps as step, index (step.value)}
			{@const active = step === current}
			{@const complete =
				!active &&
				(completed ? completed.includes(step.value) : index < activeIndex && !step.disabled)}
			{@const available = interactive && !step.disabled && (!linear || complete || active)}
			<li class="step" class:active class:complete class:disabled={step.disabled}>
				{#if available}
					<button
						class="step-control"
						type="button"
						aria-current={active ? 'step' : undefined}
						onclick={() => select(step)}
					>
						{@render stepContent(step, index, complete)}
					</button>
				{:else}
					<div class="step-control" aria-current={active ? 'step' : undefined}>
						{@render stepContent(step, index, complete)}
					</div>
				{/if}
			</li>
		{/each}
	</ol>
	{#if panel && current}
		<div
			class="step-panel sl-panel-motion"
			role="group"
			aria-labelledby={`${id}-step-${activeIndex}`}
			tabindex="-1"
			bind:this={panelElement}
			use:panelMotion={activeIndex}
		>
			<div class="sl-panel-content">
				{@render panel({
					step: current,
					index: activeIndex,
					next: () => void navigate(nextStep),
					back: () => void navigate(previousStep),
					canNext: !!nextStep,
					canBack: !!previousStep
				})}
			</div>
		</div>
	{/if}
</div>

{#snippet stepContent(step: Step, index: number, complete: boolean)}
	<span class="step-marker" aria-hidden="true">
		{#if complete}
			<span class="check"></span>
		{:else}
			{index + 1}
		{/if}
	</span>
	<span class="step-label">
		<span class="step-title" id={`${id}-step-${index}`}>{step.label}</span>
		{#if complete}<span class="sl-sr-only"> {i18n.text('Completed')}</span>{/if}
		{#if step.description}<span class="step-detail">{step.description}</span>{/if}
	</span>
{/snippet}

<style lang="sass">
.sl-stepper
	--_marker-size: var(--stepper-marker-size, 1.875rem)
	--_connector-color: var(--stepper-connector-color, var(--input-border-color))
	--_step-active-color: var(--stepper-active-color, var(--accent))
	--_step-complete-color: var(--stepper-complete-color, var(--accent-strong))
	min-inline-size: 0
	container-type: inline-size

.step-list
	display: flex
	isolation: isolate
	margin: 0
	padding: 0
	list-style: none

.step
	flex: 1 1 0
	min-inline-size: 0
	position: relative

	&:not(:last-child)::after
		content: ""
		position: absolute
		z-index: -1
		inset-block-start: calc(.25rem + var(--_marker-size) / 2)
		inset-inline-start: calc(50% + var(--_marker-size) / 2 + .25rem)
		inline-size: calc(100% - var(--_marker-size) - .5rem)
		border-block-start: 1px solid var(--_connector-color)

	&.complete::after
		border-color: var(--_step-complete-color)

.step-control
	box-sizing: border-box
	display: grid
	grid-template-columns: minmax(0, 1fr)
	justify-items: center
	align-content: start
	gap: .4rem
	inline-size: 100%
	padding: .25rem
	text-align: center
	overflow-wrap: anywhere
	background: transparent
	border: 0
	border-radius: var(--border-radius, 8px)
	color: var(--text-color)
	font: inherit

button.step-control
	cursor: pointer

	&:hover
		background-color: color-mix(in srgb, currentColor 5%, transparent)

	&:enabled:active
		background-color: var(--sl-pressed)

	&:focus-visible
		outline: var(--sl-focus-ring, 2px solid var(--accent))
		outline-offset: -1px

	@media (pointer: coarse)
		min-block-size: var(--sl-touch-target, 2.75rem)
		touch-action: manipulation

.step-marker
	display: grid
	place-items: center
	box-sizing: border-box
	inline-size: var(--_marker-size)
	block-size: var(--_marker-size)
	border: 1px solid var(--_connector-color)
	border-radius: 50%
	background-color: var(--card-background-color)
	color: var(--hint-color)
	font-size: .8125rem
	font-weight: 650
	font-variant-numeric: tabular-nums

	.active &
		border-color: var(--_step-active-color)
		background-color: var(--accent-soft)
		color: var(--text-color)
		box-shadow: 0 0 0 2px var(--accent-soft)

	.complete &
		background-color: var(--_step-complete-color)
		border-color: var(--_step-complete-color)
		color: var(--accent-contrast)

	@media (prefers-reduced-motion: no-preference)
		transition: background-color var(--sl-duration, 150ms) var(--sl-ease, ease-out), border-color var(--sl-duration, 150ms) var(--sl-ease, ease-out), box-shadow var(--sl-duration, 150ms) var(--sl-ease, ease-out)

.disabled .step-control
	opacity: var(--sl-disabled-opacity)

.check
	inline-size: .6rem
	block-size: .35rem
	border: solid currentColor
	border-width: 0 0 2px 2px
	transform: translateY(-1px) rotate(-45deg)

.step-label
	display: grid
	min-inline-size: 0
	gap: .125rem

.step-title
	font-size: .875rem
	font-weight: 600

.step-detail
	color: var(--hint-color)
	font-size: .8125rem

.step-panel
	margin-block-start: var(--spacing, 1rem)
	border-radius: var(--border-radius, 8px)

	&:focus-visible
		outline: var(--sl-focus-ring, 2px solid var(--accent))
		outline-offset: 3px

@mixin vertical-steps
	flex-direction: column
	gap: .25rem

	.step
		flex: none

		&:not(:last-child)::after
			inset-block-start: calc(.5rem + var(--_marker-size))
			inset-block-end: 0
			inset-inline-start: calc(.25rem + var(--_marker-size) / 2)
			inline-size: 0
			border-block-start-width: 0
			border-inline-start: 1px solid var(--_connector-color)

		&.complete::after
			border-color: var(--_step-complete-color)

	.step-control
		grid-template-columns: var(--_marker-size) minmax(0, 1fr)
		justify-items: start
		align-items: center
		gap: .75rem
		text-align: start

.step-list.vertical
	@include vertical-steps

@container (max-width: 26rem)
	.step-list.horizontal
		@include vertical-steps

@media (forced-colors: active)
	.step-marker, .step:not(:last-child)::after
		border-color: ButtonText

	.active .step-marker, .complete .step-marker
		forced-color-adjust: none
		background-color: Highlight
		border-color: Highlight
		color: HighlightText
</style>
